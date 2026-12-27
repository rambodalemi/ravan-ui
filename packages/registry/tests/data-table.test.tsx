import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  compareValues,
  createDataTableColumns,
  DataTable,
  type DataTableProps,
} from "@/components/data-table/data-table";

interface Order {
  id: string;
  customer: string;
  amount: number;
  status: "paid" | "open";
}

const STATUS = { paid: "پرداخت‌شده", open: "در انتظار" };
const helper = createDataTableColumns<Order>();
const columns = helper.columns([
  helper.accessor("customer", { header: "مشتری", size: 160 }),
  helper.accessor("amount", { header: "مبلغ", meta: { numeric: true } }),
  helper.accessor("status", {
    header: "وضعیت",
    cell: ({ getValue }) => STATUS[getValue()],
    meta: { filterText: (value) => STATUS[value as Order["status"]] },
  }),
]);
const names = ["علی", "پریسا", "گلناز", "چنگیز", "ژاله", "آرش", "ناصر", "یاسمن", "بابک", "کامران", "هما", "ثریا"];
const data: Order[] = names.map((customer, index) => ({
  id: String(index + 1),
  customer,
  amount: (index + 1) * 1200,
  status: index % 2 === 0 ? "paid" : "open",
}));

function setup(props: Partial<DataTableProps<Order>> = {}) {
  render(<DataTable label="سفارش‌ها" columns={columns} data={data} getRowId={(row) => row.id} {...props} />);
}
const bodyRows = () => within(screen.getAllByRole("rowgroup")[1]!).getAllByRole("row");
const firstCells = () => bodyRows().map((row) => within(row).getAllByRole("cell")[0]!.textContent);

describe("DataTable", () => {
  it("sorts in Persian alphabetical order and reports it", async () => {
    setup({ defaultPageSize: 20 });
    await userEvent.click(screen.getByRole("button", { name: "مشتری" }));
    expect(firstCells()).toEqual("آرش بابک پریسا ثریا چنگیز ژاله علی کامران گلناز ناصر هما یاسمن".split(" "));
    const header = screen.getByRole("columnheader", { name: "مشتری" });
    expect(header.getAttribute("aria-sort")).toBe("ascending");
    await userEvent.click(screen.getByRole("button", { name: "مشتری" }));
    expect(firstCells()[0]).toBe("یاسمن");
    await userEvent.click(screen.getByRole("button", { name: "مشتری" }));
    expect(firstCells()[0]).toBe("علی");
  });

  it.each([
    ["علي", 1],
    ["۱۲۰۰", 2],
    ["۱٬۲۰۰", 2],
    ["پرداخت", 6],
  ])("finds %s", async (text, count) => {
    setup({ defaultPageSize: 20 });
    await userEvent.type(screen.getByRole("searchbox"), text);
    expect(bodyRows()).toHaveLength(count);
  });

  it("pages, and returns to the first page after a filter", async () => {
    setup();
    expect(screen.getByRole("status").textContent).toBe("۱ تا ۱۰ از ۱۲");
    await userEvent.click(screen.getByRole("button", { name: "صفحه بعد" }));
    expect(screen.getByRole("status").textContent).toBe("۱۱ تا ۱۲ از ۱۲");
    await userEvent.type(screen.getByRole("searchbox"), "علی");
    expect(screen.getByRole("status").textContent).toBe("۱ تا ۱ از ۱");
    await userEvent.type(screen.getByRole("searchbox"), "ققق");
    expect(screen.getByText("نتیجه‌ای برای «علیققق» پیدا نشد.")).toBeTruthy();
  });

  it("selects rows and hides columns", async () => {
    const onSelectedIdsChange = vi.fn();
    setup({ selectable: true, onSelectedIdsChange });
    await userEvent.click(screen.getAllByRole("checkbox", { name: "انتخاب ردیف" })[1]!);
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["2"]);
    const all = screen.getByRole<HTMLInputElement>("checkbox", { name: "انتخاب همه ردیف‌های این صفحه" });
    expect(all.indeterminate).toBe(true);
    await userEvent.click(all);
    expect(onSelectedIdsChange.mock.lastCall![0]).toHaveLength(10);
    await userEvent.click(screen.getByRole("button", { name: "ستون‌ها" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "مبلغ" }));
    expect(screen.queryByRole("columnheader", { name: "مبلغ", hidden: true })).toBeNull();
  });

  it("leaves sorting and paging to a server", async () => {
    const onSortingChange = vi.fn();
    const onPaginationChange = vi.fn();
    setup({
      manual: true,
      rowCount: 240,
      data: data.slice(0, 10),
      sorting: [],
      pagination: { pageIndex: 0, pageSize: 10 },
      onSortingChange,
      onPaginationChange,
    });
    expect(screen.getByRole("status").textContent).toBe("۱ تا ۱۰ از ۲۴۰");
    await userEvent.click(screen.getByRole("button", { name: "مشتری" }));
    expect(onSortingChange).toHaveBeenCalledWith([{ id: "customer", desc: false }]);
    expect(firstCells()[0]).toBe("علی");
    await userEvent.click(screen.getByRole("button", { name: "صفحه بعد" }));
    expect(onPaginationChange).toHaveBeenCalledWith({ pageIndex: 1, pageSize: 10 });
  });

  it("shows loading, empty and error states", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<DataTable label="t" columns={columns} data={[]} getRowId={(row) => row.id} loading />);
    expect(screen.getByRole("status").textContent).toBe("در حال بارگذاری");
    rerender(<DataTable label="t" columns={columns} data={[]} getRowId={(row) => row.id} />);
    expect(screen.getByText("هنوز داده‌ای ثبت نشده است.")).toBeTruthy();
    rerender(<DataTable label="t" columns={columns} data={[]} getRowId={(row) => row.id} error onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "تلاش دوباره" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("pins with logical offsets", () => {
    setup({ selectable: true, stickyColumns: { start: ["customer"] } });
    const cell = screen.getByRole("columnheader", { name: "مشتری" });
    expect(cell.getAttribute("style")).toContain("inset-inline-start: 44px");
  });

  it("orders values", () => {
    expect([3, null, 1].sort(compareValues)).toEqual([null, 1, 3]);
    expect(["فاکتور ۱۰", "فاکتور 2"].sort(compareValues)).toEqual(["فاکتور 2", "فاکتور ۱۰"]);
  });
});
