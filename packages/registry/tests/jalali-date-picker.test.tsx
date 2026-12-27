import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  dateToIso,
  formatJalali,
  formatJalaliLong,
  isoToDate,
  isoToJalali,
  jalaliToIso,
  parseJalaliDate,
  pickRangeDay,
  resolveDateTexts,
} from "@/components/jalali-date-picker/jalali-date";
import { JalaliDatePicker } from "@/components/jalali-date-picker/jalali-date-picker";

const box = () => screen.getByRole<HTMLInputElement>("textbox");
const hidden = (name: string) => document.querySelector<HTMLInputElement>(`input[type=hidden][name="${name}"]`)!.value;
const NONE = { from: null, to: null };

describe("jalali dates", () => {
  it("agrees with Intl for every day from 1250 to 1450", () => {
    const intl = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      timeZone: "UTC",
    });
    const mismatches: string[] = [];
    for (let time = Date.UTC(1871, 2, 22); time < Date.UTC(2071, 2, 20); time += 86_400_000) {
      const iso = new Date(time).toISOString().slice(0, 10);
      const parts = Object.fromEntries(intl.formatToParts(time).map(({ type, value }) => [type, value]));
      const expected = `${parts.relatedYear ?? parts.year}/${parts.month}/${parts.day}`;
      const jalali = isoToJalali(iso);
      const actual = jalali && `${jalali.year}/${jalali.month}/${jalali.day}`;
      if (actual !== expected || jalaliToIso(jalali!) !== iso) mismatches.push(`${iso}: ${actual} ${expected}`);
    }
    expect(mismatches).toEqual([]);
  }, 60_000);

  it("keeps the local day for every hour", () => {
    expect(dateToIso(new Date(2026, 11, 27, 0, 0))).toBe("2026-12-27");
    expect(dateToIso(new Date(2026, 11, 27, 23, 59))).toBe("2026-12-27");
    expect(isoToDate("2026-02-30")).toBeNull();
    expect(isoToDate("2026-12-27")?.getHours()).toBe(12);
  });

  it("knows leap years", () => {
    expect(parseJalaliDate("1403/12/30").iso).toBe("2025-03-20");
    expect(parseJalaliDate("1404/12/30").iso).toBeNull();
    expect(parseJalaliDate("1404/12/29").iso).toBe("2026-03-20");
    expect(parseJalaliDate("1405/07/31").iso).toBeNull();
    expect(parseJalaliDate("1405/13/01").iso).toBeNull();
  });

  it.each(["۱۴۰۵/۱۰/۶", "1405-10-06", "14051006", "١٤٠٥/١٠/٠٦", "1405.10.6", "\u200f۱۴۰۵/۱۰/۰۶"])("reads %s", (text) => {
    expect(parseJalaliDate(text).iso).toBe("2026-12-27");
  });

  it("formats dates", () => {
    expect(formatJalali("2026-12-27")).toBe("۱۴۰۵/۱۰/۰۶");
    expect(formatJalaliLong("2026-12-27")).toBe("یکشنبه ۶ دی ۱۴۰۵");
    expect(formatJalaliLong("2026-12-27", "en")).toBe("Sunday 6 Dey 1405");
  });

  it("resolves limits and order", () => {
    const result = resolveDateTexts({ from: "1405/10/06", to: "1405/10/01" }, {});
    expect(result.value).toEqual({ from: "2026-12-27", to: null });
    expect(result.problems.to?.kind).toBe("order");
    expect(resolveDateTexts({ from: "1405/10/06", to: "" }, { min: "2026-12-28" }).problems.from?.kind).toBe("min");
    expect(
      resolveDateTexts({ from: "1405/10/06", to: "" }, { isDateDisabled: () => true }).problems.from?.kind,
    ).toBe("disabled");
  });

  it("builds ranges", () => {
    expect(pickRangeDay(NONE, "2026-12-27")).toEqual({ from: "2026-12-27", to: null });
    expect(pickRangeDay({ from: "2026-12-27", to: null }, "2026-12-29")).toEqual({ from: "2026-12-27", to: "2026-12-29" });
    expect(pickRangeDay({ from: "2026-12-27", to: null }, "2026-12-20")).toEqual({ from: "2026-12-20", to: null });
    expect(pickRangeDay({ from: "2026-12-20", to: "2026-12-27" }, "2026-12-22")).toEqual({ from: "2026-12-22", to: null });
  });
});

describe("JalaliDatePicker", () => {
  it("submits Gregorian ISO for a typed date", async () => {
    const onValueChange = vi.fn();
    render(<JalaliDatePicker name="date" onValueChange={onValueChange} />);
    await userEvent.type(box(), "۱۴۰۵/۱۰");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.type(box(), "/6");
    expect(hidden("date")).toBe("2026-12-27");
    await userEvent.tab();
    expect(box().value).toBe("۱۴۰۵/۱۰/۰۶");
    expect(screen.getByText("یکشنبه ۶ دی ۱۴۰۵")).toBeTruthy();
  });

  it("rejects an impossible date", async () => {
    render(<JalaliDatePicker name="date" />);
    await userEvent.type(box(), "1404/12/3");
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.type(box(), "0");
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(hidden("date")).toBe("");
    expect(box().value).toBe("۱۴۰۴/۱۲/۳۰");
    expect(box().validity.customError).toBe(true);
  });

  it("picks a day with the keyboard, with ArrowLeft as the next day", async () => {
    render(<JalaliDatePicker name="date" defaultValue="2026-12-27" />);
    await userEvent.click(box());
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement?.getAttribute("aria-label")).toContain("یکشنبه ۶ دی ۱۴۰۵");
    await userEvent.keyboard("{ArrowLeft}{ArrowDown}{Enter}");
    expect(hidden("date")).toBe("2027-01-04");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "باز کردن تقویم" }));
  });

  it("starts the week on Saturday", async () => {
    render(<JalaliDatePicker />);
    await userEvent.click(screen.getByRole("button"));
    const headers = within(screen.getByRole("grid")).getAllByRole("columnheader", { hidden: true });
    expect(headers.map((header) => header.getAttribute("aria-label"))[0]).toBe("شنبه");
  });

  it("jumps by month and year, then clears", async () => {
    render(<JalaliDatePicker name="date" defaultValue="2026-12-27" />);
    await userEvent.click(screen.getByRole("button"));
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "سال" }), "1370");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "ماه" }), "فروردین");
    await userEvent.click(screen.getByRole("button", { name: "پنجشنبه ۱ فروردین ۱۳۷۰" }));
    expect(hidden("date")).toBe("1991-03-21");
    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(screen.getByRole("button", { name: "پاک کردن" }));
    expect(hidden("date")).toBe("");
  });

  it("selects a range", async () => {
    const onValueChange = vi.fn();
    render(<JalaliDatePicker mode="range" name="stay" defaultValue={{ from: "2026-12-27", to: null }} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(screen.getByRole("button", { name: /۱۰ دی ۱۴۰۵/ }));
    expect(onValueChange).toHaveBeenLastCalledWith({ from: "2026-12-27", to: "2026-12-31" });
    expect(hidden("stay.from")).toBe("2026-12-27");
    expect(hidden("stay.to")).toBe("2026-12-31");
    await userEvent.type(screen.getByLabelText("تا تاریخ"), "{Backspace}{Backspace}{Backspace}/01");
    expect(screen.getByRole("alert").textContent).toContain("تاریخ پایان");
    expect(hidden("stay.to")).toBe("");
  });

  it("never offers disabled days", async () => {
    const onValueChange = vi.fn();
    render(<JalaliDatePicker defaultValue="2026-12-27" min="2026-12-25" isDateDisabled={(date) => date === "2026-12-28"} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /دوشنبه ۷ دی ۱۴۰۵/ }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /پنجشنبه ۳ دی ۱۴۰۵/ }).disabled).toBe(true);
  });
});
