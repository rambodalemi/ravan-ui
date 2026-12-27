"use client";

import * as React from "react";
import {
  columnFilteringFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type Column,
  type PaginationState,
  type RowData,
  type SortingState,
  type TableOptions,
  type Updater,
} from "@tanstack/react-table";
import * as PopoverPrimitive from "radix-ui/popover";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Columns3, Search } from "lucide-react";
import { comparePersian, formatNumber, toSearchKey, type PersianLocale } from "@/lib/persian";
import { cn } from "@/lib/utils";

interface DataTableColumnMeta {
  /** Name used in the column menu when the header is not plain text. */
  label?: string;
  /** Tabular figures, aligned on the units digit. */
  numeric?: boolean;
  /** Text to search when the cell shows something other than its raw value. */
  filterText?: (value: unknown) => string;
}

const features = tableFeatures({
  columnFilteringFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  columnMeta: {} as DataTableColumnMeta,
});

type DataTableFeatures = typeof features;
type DataTableColumns<TData extends RowData> = TableOptions<DataTableFeatures, TData>["columns"];

/** Typed builder for the columns prop. */
function createDataTableColumns<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>();
}

interface DataTableLabels {
  search: string;
  columns: string;
  loading: string;
  empty: string;
  noResults: (filter: string) => string;
  error: string;
  retry: string;
  selectPage: string;
  selectRow: string;
  selected: (count: number) => string;
  range: (from: number, to: number, total: number) => string;
  pageSize: string;
  pagination: string;
  previousPage: string;
  nextPage: string;
}

const LABELS: Record<PersianLocale, DataTableLabels> = {
  fa: {
    search: "جستجو",
    columns: "ستون‌ها",
    loading: "در حال بارگذاری",
    empty: "هنوز داده‌ای ثبت نشده است.",
    noResults: (filter) => `نتیجه‌ای برای «${filter}» پیدا نشد.`,
    error: "بارگذاری داده‌ها انجام نشد.",
    retry: "تلاش دوباره",
    selectPage: "انتخاب همه ردیف‌های این صفحه",
    selectRow: "انتخاب ردیف",
    selected: (count) => `${formatNumber(count)} ردیف انتخاب شده`,
    range: (from, to, total) => `${formatNumber(from)} تا ${formatNumber(to)} از ${formatNumber(total)}`,
    pageSize: "تعداد در صفحه",
    pagination: "صفحه‌بندی",
    previousPage: "صفحه قبل",
    nextPage: "صفحه بعد",
  },
  en: {
    search: "Search",
    columns: "Columns",
    loading: "Loading",
    empty: "There is no data yet.",
    noResults: (filter) => `No results for "${filter}".`,
    error: "The data could not be loaded.",
    retry: "Try again",
    selectPage: "Select all rows on this page",
    selectRow: "Select row",
    selected: (count) => `${count} selected`,
    range: (from, to, total) => `${from} to ${to} of ${total}`,
    pageSize: "Rows per page",
    pagination: "Pagination",
    previousPage: "Previous page",
    nextPage: "Next page",
  },
};

/** Orders numbers and dates by value and everything else by Persian collation. Empty values come first. */
function compareValues(a: unknown, b: unknown): number {
  const isEmptyA = a === null || a === undefined || a === "";
  const isEmptyB = b === null || b === undefined || b === "";
  if (isEmptyA || isEmptyB) return Number(isEmptyB) - Number(isEmptyA);
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return comparePersian(String(a), String(b));
}

function applyUpdater<T>(updater: Updater<T>, current: T): T {
  return typeof updater === "function" ? (updater as (current: T) => T)(current) : updater;
}

function useControllable<T>(controlled: T | undefined, initial: T, onChange: ((value: T) => void) | undefined) {
  const [internal, setInternal] = React.useState(initial);
  const value = controlled !== undefined ? controlled : internal;
  const setValue = (updater: Updater<T>) => {
    const next = applyUpdater(updater, value);
    setInternal(() => next);
    onChange?.(next);
  };
  return [value, setValue] as const;
}

const CONTROL = cn(
  "inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-background text-sm text-foreground coarse:min-h-11",
  "transition-colors duration-fast ease-signature hover:bg-muted",
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  "disabled:pointer-events-none disabled:opacity-40",
);

function Checkbox({
  label,
  indeterminate = false,
  children,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { label?: string; indeterminate?: boolean }) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label className={cn("flex cursor-pointer items-center", className)}>
      <input
        ref={ref}
        type="checkbox"
        aria-label={label}
        className="size-4 shrink-0 cursor-pointer accent-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        {...props}
      />
      {children}
    </label>
  );
}

const SELECTION_COLUMN = "select";

interface DataTableProps<TData extends RowData> {
  /** Names the table for screen readers. */
  label: string;
  columns: DataTableColumns<TData>;
  data: TData[];
  getRowId: (row: TData) => string;
  sorting?: SortingState;
  defaultSorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
  pagination?: PaginationState;
  defaultPageSize?: number;
  onPaginationChange?: (pagination: PaginationState) => void;
  pageSizes?: number[];
  filter?: string;
  onFilterChange?: (filter: string) => void;
  /** Set when a server sorts, filters and pages. Then data holds one page and rowCount is required. */
  manual?: boolean;
  rowCount?: number;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  defaultHiddenColumns?: string[];
  /** Column ids that stay visible while scrolling. Give each one a size. */
  stickyColumns?: { start?: string[]; end?: string[] };
  loading?: boolean;
  /** true shows the default message. */
  error?: React.ReactNode;
  onRetry?: () => void;
  empty?: React.ReactNode;
  /** Extra controls next to the search field. */
  toolbar?: React.ReactNode;
  locale?: PersianLocale;
  labels?: Partial<DataTableLabels>;
  className?: string;
}

function DataTable<TData extends RowData>({
  label,
  columns,
  data,
  getRowId,
  sorting: sortingProp,
  defaultSorting = [],
  onSortingChange,
  pagination: paginationProp,
  defaultPageSize = 10,
  onPaginationChange,
  pageSizes = [10, 20, 50],
  filter: filterProp,
  onFilterChange,
  manual = false,
  rowCount,
  selectable = false,
  selectedIds: selectedIdsProp,
  onSelectedIdsChange,
  defaultHiddenColumns = [],
  stickyColumns,
  loading = false,
  error,
  onRetry,
  empty,
  toolbar,
  locale = "fa",
  labels: labelsProp,
  className,
}: DataTableProps<TData>) {
  const labels = { ...LABELS[locale], ...labelsProp };
  const isRtl = locale === "fa";
  const [sorting, setSorting] = useControllable(sortingProp, defaultSorting, onSortingChange);
  const [requestedPage, setPagination] = useControllable(
    paginationProp,
    { pageIndex: 0, pageSize: defaultPageSize },
    onPaginationChange,
  );
  const [filter, setFilter] = useControllable(filterProp, "", onFilterChange);
  const [selectedIds, setSelectedIds] = useControllable(selectedIdsProp, [], onSelectedIdsChange);
  const [columnVisibility, setColumnVisibility] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(defaultHiddenColumns.map((id) => [id, false])),
  );
  const rowSelection = React.useMemo(() => Object.fromEntries(selectedIds.map((id) => [id, true as const])), [selectedIds]);

  const allColumns = React.useMemo<DataTableColumns<TData>>(() => {
    if (!selectable) return columns;
    const { selectPage, selectRow } = { ...LABELS[locale], ...labelsProp };
    const selection = createDataTableColumns<TData>().display({
      id: SELECTION_COLUMN,
      size: 44,
      enableSorting: false,
      enableHiding: false,
      header: ({ table }) => (
        <Checkbox
          label={selectPage}
          className="-m-2 justify-center p-2 coarse:min-h-11"
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
          onChange={(event) => table.toggleAllPageRowsSelected(event.target.checked)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          label={selectRow}
          className="-m-2 justify-center p-2 coarse:min-h-11"
          checked={row.getIsSelected()}
          onChange={(event) => row.toggleSelected(event.target.checked)}
        />
      ),
    });
    return [selection, ...columns];
  }, [columns, selectable, locale, labelsProp]);

  const goToFirstPage = () => {
    if (requestedPage.pageIndex !== 0) setPagination({ ...requestedPage, pageIndex: 0 });
  };

  const startColumns = stickyColumns?.start ?? [];
  const table = useTable({
    features,
    columns: allColumns,
    data,
    getRowId: (row) => getRowId(row),
    defaultColumn: {
      sortFn: (a, b, columnId) => compareValues(a.getValue(columnId), b.getValue(columnId)),
      cell: ({ getValue }) => {
        const value = getValue();
        if (typeof value === "number") return <bdi dir="ltr">{formatNumber(value, { locale })}</bdi>;
        return value as React.ReactNode;
      },
    },
    globalFilterFn: (row, columnId, search: string): boolean => {
      const value = row.getValue(columnId);
      if (value === null || value === undefined) return false;
      const filterText = table.getColumn(columnId)?.columnDef.meta?.filterText;
      return toSearchKey(filterText ? filterText(value) : String(value)).includes(search);
    },
    getColumnCanGlobalFilter: () => true,
    sortDescFirst: false,
    enableMultiSort: false,
    manualFiltering: manual,
    manualPagination: manual,
    manualSorting: manual,
    rowCount: manual ? rowCount : undefined,
    autoResetPageIndex: false,
    state: {
      sorting,
      pagination: requestedPage,
      globalFilter: toSearchKey(filter),
      rowSelection,
      columnVisibility,
      columnPinning: {
        start: startColumns.length > 0 && selectable ? [SELECTION_COLUMN, ...startColumns] : startColumns,
        end: stickyColumns?.end ?? [],
      },
    },
    onSortingChange: (updater) => {
      setSorting(updater);
      goToFirstPage();
    },
    onRowSelectionChange: (updater) => {
      const next = applyUpdater(updater, rowSelection);
      setSelectedIds(Object.keys(next).filter((id) => next[id]));
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const total = manual ? (rowCount ?? data.length) : table.getFilteredRowModel().rows.length;
  const { pageSize } = requestedPage;
  const lastPage = Math.max(0, Math.ceil(total / pageSize) - 1);
  const pageIndex = Math.min(requestedPage.pageIndex, lastPage);
  const isPastEnd = !loading && !error && requestedPage.pageIndex > lastPage;
  React.useEffect(() => {
    if (isPastEnd) setPagination({ pageIndex: lastPage, pageSize });
  });

  const rows = table.getRowModel().rows;
  const hideableColumns = table.getAllLeafColumns().filter((column) => column.getCanHide());
  const visibleColumns = table.getVisibleLeafColumns();
  const lastStartId = table.getStartVisibleLeafColumns().at(-1)?.id;
  const firstEndId = table.getEndVisibleLeafColumns()[0]?.id;
  const showRows = !error && rows.length > 0;
  const PreviousIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const cellProps = (column: Column<DataTableFeatures, TData, unknown>) => {
    const pinned = column.getIsPinned();
    const isNumeric = column.columnDef.meta?.numeric;
    const size = column.getSize();
    const isFixed = pinned || column.id === SELECTION_COLUMN;
    return {
      className: cn(
        "whitespace-nowrap px-3 py-2.5 text-start",
        isNumeric && "tabular-nums",
        isNumeric && !isRtl && "text-end",
        pinned && "sticky z-10 overflow-hidden text-ellipsis bg-inherit",
        pinned === "start" && column.id === lastStartId && "border-e border-border",
        pinned === "end" && column.id === firstEndId && "border-s border-border",
      ),
      style: {
        ...(isFixed && { width: size, minWidth: size, maxWidth: size }),
        ...(pinned === "start" && { insetInlineStart: column.getStart("start") }),
        ...(pinned === "end" && { insetInlineEnd: column.getAfter("end") }),
      },
    };
  };

  const columnLabel = (column: Column<DataTableFeatures, TData, unknown>) => {
    const { header, meta } = column.columnDef;
    return meta?.label ?? (typeof header === "string" ? header : column.id);
  };

  const placeholder = (content: React.ReactNode) => (
    <tr>
      <td colSpan={visibleColumns.length} className="px-3 py-12 text-center text-muted-foreground">
        {content}
      </td>
    </tr>
  );

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className={cn("grid min-w-0 gap-3 text-sm", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-48 sm:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            aria-label={labels.search}
            placeholder={labels.search}
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              goToFirstPage();
            }}
            className={cn(
              "h-9 w-full rounded-md border border-input bg-background pe-3 ps-9 text-base text-foreground sm:fine:text-sm coarse:min-h-11",
              "placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            )}
          />
        </div>
        {toolbar}
        <PopoverPrimitive.Root>
          <PopoverPrimitive.Trigger className={cn(CONTROL, "ms-auto px-3")}>
            <Columns3 aria-hidden="true" className="size-4" />
            {labels.columns}
          </PopoverPrimitive.Trigger>
          <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content
              dir={isRtl ? "rtl" : "ltr"}
              align="end"
              sideOffset={4}
              collisionPadding={8}
              aria-label={labels.columns}
              className={cn(
                "z-50 max-h-[var(--radix-popover-content-available-height)] min-w-44 origin-[var(--radix-popover-content-transform-origin)] overflow-y-auto",
                "rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md outline-none",
                "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
                "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-fast ease-signature",
              )}
            >
              {hideableColumns.map((column) => (
                <Checkbox
                  key={column.id}
                  className="gap-2 rounded-sm px-2 py-1.5 hover:bg-muted coarse:min-h-11"
                  checked={column.getIsVisible()}
                  disabled={
                    column.getIsVisible() && hideableColumns.filter((other) => other.getIsVisible()).length === 1
                  }
                  onChange={(event) => column.toggleVisibility(event.target.checked)}
                >
                  {columnLabel(column)}
                </Checkbox>
              ))}
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        </PopoverPrimitive.Root>
      </div>

      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        className="overflow-x-auto rounded-md border border-border bg-card focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <table aria-label={label} aria-busy={loading || undefined} className="w-full border-collapse text-card-foreground">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b border-border bg-muted">
                {group.headers.map((header) => {
                  const { column } = header;
                  const sorted = column.getIsSorted();
                  const { className: cellClass, style } = cellProps(column);
                  const content = header.isPlaceholder ? null : <table.FlexRender header={header} />;
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      colSpan={header.colSpan}
                      style={style}
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                      className={cn(cellClass, "font-medium text-muted-foreground")}
                    >
                      {column.getCanSort() && !header.isPlaceholder ? (
                        <button
                          type="button"
                          onClick={() => column.toggleSorting()}
                          className={cn(
                            "-mx-2 -my-1 inline-flex items-center gap-1.5 rounded-sm px-2 py-1 font-medium coarse:min-h-11",
                            "transition-colors duration-fast ease-signature hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                            sorted && "text-foreground",
                          )}
                        >
                          {content}
                          {sorted === "asc" && <ArrowUp aria-hidden="true" className="size-3.5" />}
                          {sorted === "desc" && <ArrowDown aria-hidden="true" className="size-3.5" />}
                          {!sorted && <ChevronsUpDown aria-hidden="true" className="size-3.5 opacity-60" />}
                        </button>
                      ) : (
                        content
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className={cn(loading && showRows && "opacity-60")}>
            {showRows &&
              rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-b border-border bg-card last:border-b-0 hover:bg-muted",
                    row.getIsSelected() && "bg-muted",
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} {...cellProps(cell.column)}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            {Boolean(error) &&
              placeholder(
                <div role="alert" className="grid justify-items-center gap-3">
                  <p className="text-destructive-text">{error === true ? labels.error : error}</p>
                  {onRetry && (
                    <button type="button" className={cn(CONTROL, "px-4")} onClick={onRetry}>
                      {labels.retry}
                    </button>
                  )}
                </div>,
              )}
            {!error &&
              !showRows &&
              loading &&
              Array.from({ length: Math.min(pageSize, 5) }, (_, index) => (
                <tr key={index} aria-hidden="true" className="border-b border-border last:border-b-0">
                  {visibleColumns.map((column) => (
                    <td key={column.id} className="px-3 py-2.5">
                      <div className="h-6 animate-pulse rounded-sm bg-muted motion-reduce:animate-none" />
                    </td>
                  ))}
                </tr>
              ))}
            {!error &&
              !showRows &&
              !loading &&
              placeholder(filter.trim() ? labels.noResults(filter.trim()) : (empty ?? labels.empty))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
        <p role="status" className="tabular-nums">
          {loading && !showRows
            ? labels.loading
            : labels.range(total === 0 ? 0 : pageIndex * pageSize + 1, Math.min(total, (pageIndex + 1) * pageSize), total)}
          {selectedIds.length > 0 && (
            <span className="ms-3 font-medium text-foreground">{labels.selected(selectedIds.length)}</span>
          )}
        </p>
        <nav aria-label={labels.pagination} className="ms-auto flex items-center gap-2">
          <label className="flex items-center gap-2">
            <span className="hidden sm:inline">{labels.pageSize}</span>
            <select
              aria-label={labels.pageSize}
              value={pageSize}
              onChange={(event) => setPagination({ pageIndex: 0, pageSize: Number(event.target.value) })}
              className={cn(CONTROL, "px-2 text-base tabular-nums sm:fine:text-sm")}
            >
              {[...new Set([...pageSizes, pageSize])]
                .sort((a, b) => a - b)
                .map((size) => (
                  <option key={size} value={size}>
                    {formatNumber(size, { locale })}
                  </option>
                ))}
            </select>
          </label>
          <button
            type="button"
            aria-label={labels.previousPage}
            disabled={pageIndex === 0}
            onClick={() => setPagination({ pageIndex: pageIndex - 1, pageSize })}
            className={cn(CONTROL, "w-9 coarse:w-11")}
          >
            <PreviousIcon aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label={labels.nextPage}
            disabled={pageIndex >= lastPage}
            onClick={() => setPagination({ pageIndex: pageIndex + 1, pageSize })}
            className={cn(CONTROL, "w-9 coarse:w-11")}
          >
            <NextIcon aria-hidden="true" className="size-4" />
          </button>
        </nav>
      </div>
    </div>
  );
}

export {
  DataTable,
  compareValues,
  createDataTableColumns,
  type DataTableColumnMeta,
  type DataTableColumns,
  type DataTableLabels,
  type DataTableProps,
};
