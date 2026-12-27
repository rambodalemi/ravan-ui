"use client";

import * as React from "react";
import { DayPicker, enUS, faIR } from "@daypicker/persian";
import * as PopoverPrimitive from "radix-ui/popover";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { toLocaleDigits, type PersianLocale } from "@/lib/persian";
import { cn } from "@/lib/utils";
import {
  cleanDateText,
  dateToIso,
  findDateProblem,
  formatJalali,
  formatJalaliLong,
  getMonthName,
  getWeekdayName,
  isoToDate,
  isoToJalali,
  jalaliToIso,
  pickRangeDay,
  resolveDateTexts,
  todayIso,
  type DateField,
  type DateLimits,
  type JalaliDateRange,
} from "./jalali-date";

interface JalaliDatePickerLabels {
  open: string;
  calendar: string;
  from: string;
  to: string;
  rangeSeparator: string;
  today: string;
  clear: string;
  previousMonth: string;
  nextMonth: string;
  month: string;
  year: string;
  selected: string;
  invalid: string;
  disabled: string;
  order: string;
  min: (date: string) => string;
  max: (date: string) => string;
}

const LABELS: Record<PersianLocale, JalaliDatePickerLabels> = {
  fa: {
    open: "باز کردن تقویم",
    calendar: "تقویم",
    from: "از تاریخ",
    to: "تا تاریخ",
    rangeSeparator: "تا",
    today: "امروز",
    clear: "پاک کردن",
    previousMonth: "ماه قبل",
    nextMonth: "ماه بعد",
    month: "ماه",
    year: "سال",
    selected: "انتخاب‌شده",
    invalid: "این تاریخ در تقویم وجود ندارد. نمونه درست: ۱۴۰۵/۱۰/۰۶",
    disabled: "این روز قابل انتخاب نیست.",
    order: "تاریخ پایان نباید قبل از تاریخ شروع باشد.",
    min: (date) => `تاریخ نباید قبل از ${date} باشد.`,
    max: (date) => `تاریخ نباید بعد از ${date} باشد.`,
  },
  en: {
    open: "Open calendar",
    calendar: "Calendar",
    from: "Start date",
    to: "End date",
    rangeSeparator: "to",
    today: "Today",
    clear: "Clear",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    month: "Month",
    year: "Year",
    selected: "selected",
    invalid: "This Jalali date does not exist. Example: 1405/10/06",
    disabled: "This day cannot be selected.",
    order: "The end date cannot be before the start date.",
    min: (date) => `Choose ${date} or later.`,
    max: (date) => `Choose ${date} or earlier.`,
  },
};

const EMPTY: JalaliDateRange = { from: null, to: null };

type DayPickerProps = React.ComponentProps<typeof DayPicker>;
type CalendarComponents = NonNullable<DayPickerProps["components"]>;

const CalendarSelect: NonNullable<CalendarComponents["Dropdown"]> = ({ options, className, ...props }) => (
  <span className="relative inline-flex items-center">
    <select
      {...props}
      className={cn(
        "h-9 cursor-pointer appearance-none [field-sizing:content] rounded-md bg-transparent pe-6 ps-2 text-base font-medium tabular-nums text-foreground sm:fine:text-sm coarse:h-11",
        "transition-colors duration-fast ease-signature hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "[&>option]:bg-popover [&>option]:text-popover-foreground",
        className,
      )}
    >
      {options?.map(({ value, label, disabled }) => (
        <option key={value} value={value} disabled={disabled}>
          {label}
        </option>
      ))}
    </select>
    <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-1.5 size-3.5 text-muted-foreground" />
  </span>
);

const CALENDAR_COMPONENTS: CalendarComponents = {
  Dropdown: CalendarSelect,
  Chevron: ({ orientation }) =>
    orientation === "left" ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />,
};

const NAV_BUTTON = cn(
  "inline-flex size-9 items-center justify-center rounded-md text-muted-foreground coarse:size-11",
  "transition-colors duration-fast ease-signature hover:bg-muted hover:text-foreground",
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-40",
);

const FOOTER_BUTTON = cn(
  "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-accent coarse:h-11",
  "transition-colors duration-fast ease-signature hover:bg-muted",
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40",
);

const CALENDAR_CLASSES: DayPickerProps["classNames"] = {
  root: "w-full",
  months: "w-full",
  month: "grid w-full grid-cols-[auto_1fr_auto] items-center gap-y-1",
  month_caption: "flex justify-center",
  dropdowns: "flex items-center gap-1",
  button_previous: NAV_BUTTON,
  button_next: NAV_BUTTON,
  month_grid: "col-span-3 w-full table-fixed border-collapse",
  weekday: "h-8 text-center text-xs font-normal text-muted-foreground last:text-destructive-text",
  day: "p-0 text-center",
  day_button: cn(
    "inline-flex h-9 w-full items-center justify-center rounded-md text-sm tabular-nums coarse:h-11",
    "hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    "disabled:pointer-events-none",
  ),
  today: "[&>button]:font-bold [&>button]:underline [&>button]:decoration-2 [&>button]:underline-offset-4",
  outside: "[&>button]:text-muted-foreground",
  disabled: "[&>button]:cursor-not-allowed [&>button]:opacity-40 [&>button]:hover:bg-transparent",
  selected: "[&>button]:bg-foreground [&>button]:text-background [&>button]:hover:bg-foreground",
  range_middle:
    "[&>button]:rounded-none [&>button]:!bg-muted [&>button]:!text-foreground",
};

interface CalendarProps {
  mode: "single" | "range";
  value: JalaliDateRange;
  locale: PersianLocale;
  labels: JalaliDatePickerLabels;
  limits: DateLimits;
  onPick: (day: string) => void;
  onClear: () => void;
}

function Calendar({ mode, value, locale, labels, limits, onPick, onClear }: CalendarProps) {
  const today = todayIso();
  const currentYear = isoToJalali(today)!.year;
  const start = limits.min ?? jalaliToIso({ year: currentYear - 100, month: 1, day: 1 })!;
  const end = limits.max ?? jalaliToIso({ year: currentYear + 10, month: 12, day: 1 })!;
  const target = value.from ?? today;
  const initial = target < start ? start : target > end ? end : target;
  const isAllowed = (iso: string) => findDateProblem(iso, limits) === null;

  const caption = (date: Date) =>
    `${getMonthName(date, locale)} ${toLocaleDigits(isoToJalali(dateToIso(date))!.year, locale)}`;

  const shared = {
    autoFocus: true,
    dir: locale === "fa" ? "rtl" : "ltr",
    locale: locale === "fa" ? faIR : enUS,
    numerals: locale === "fa" ? "arabext" : "latn",
    weekStartsOn: 6,
    navLayout: "around",
    captionLayout: "dropdown",
    fixedWeeks: true,
    showOutsideDays: true,
    defaultMonth: isoToDate(initial)!,
    startMonth: isoToDate(value.from && value.from < start ? value.from : start)!,
    endMonth: isoToDate(value.from && value.from > end ? value.from : end)!,
    disabled: (date) => !isAllowed(dateToIso(date)),
    modifiers: { friday: { dayOfWeek: [5] } },
    modifiersClassNames: { friday: "[&>button]:text-destructive-text" },
    classNames: CALENDAR_CLASSES,
    components: CALENDAR_COMPONENTS,
    formatters: {
      formatCaption: caption,
      formatMonthDropdown: (date) => getMonthName(date, locale),
    },
    labels: {
      labelGrid: caption,
      labelWeekday: (date) => getWeekdayName(date, locale),
      labelPrevious: () => labels.previousMonth,
      labelNext: () => labels.nextMonth,
      labelMonthDropdown: () => labels.month,
      labelYearDropdown: () => labels.year,
      labelDayButton: (date, modifiers) =>
        [
          modifiers.today && labels.today,
          formatJalaliLong(dateToIso(date), locale),
          modifiers.selected && labels.selected,
        ]
          .filter(Boolean)
          .join(locale === "fa" ? "، " : ", "),
    },
  } satisfies DayPickerProps;
  const from = isoToDate(value.from) ?? undefined;
  const to = isoToDate(value.to) ?? undefined;

  return (
    <>
      {mode === "range" ? (
        <DayPicker
          {...shared}
          mode="range"
          selected={from && { from, to }}
          onSelect={(_, day) => onPick(dateToIso(day))}
        />
      ) : (
        <DayPicker {...shared} mode="single" required selected={from} onSelect={(day) => onPick(dateToIso(day))} />
      )}
      <div className="mt-1 flex items-center justify-between border-t border-border pt-1">
        <button type="button" className={FOOTER_BUTTON} disabled={!isAllowed(today)} onClick={() => onPick(today)}>
          {labels.today}
        </button>
        <button type="button" className={FOOTER_BUTTON} onClick={onClear}>
          {labels.clear}
        </button>
      </div>
    </>
  );
}

interface JalaliDatePickerBaseProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "dir" | "inputMode"
  > {
  /** Earliest day, as Gregorian YYYY-MM-DD. */
  min?: string;
  /** Latest day, as Gregorian YYYY-MM-DD. */
  max?: string;
  /** Receives Gregorian YYYY-MM-DD. */
  isDateDisabled?: (date: string) => boolean;
  /** Shows the selected date in words under the field. */
  showLongDate?: boolean;
  locale?: PersianLocale;
  labels?: Partial<JalaliDatePickerLabels>;
}

interface JalaliDatePickerSingleProps extends JalaliDatePickerBaseProps {
  mode?: "single";
  /** Gregorian YYYY-MM-DD, or null. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

interface JalaliDatePickerRangeProps extends JalaliDatePickerBaseProps {
  mode: "range";
  value?: JalaliDateRange;
  defaultValue?: JalaliDateRange;
  onValueChange?: (value: JalaliDateRange) => void;
}

type JalaliDatePickerProps = JalaliDatePickerSingleProps | JalaliDatePickerRangeProps;

function toRange(value: string | JalaliDateRange | null | undefined): JalaliDateRange {
  if (value === null || value === undefined || value === "") return EMPTY;
  return typeof value === "string" ? { from: value, to: null } : value;
}

const JalaliDatePicker = React.forwardRef<HTMLInputElement, JalaliDatePickerProps>((allProps, ref) => {
  const {
    mode = "single",
    value: valueProp,
    defaultValue,
    onValueChange,
    min,
    max,
    isDateDisabled,
    showLongDate = true,
    locale = "fa",
    labels: labelsProp,
    placeholder,
    name,
    form,
    id: idProp,
    className,
    disabled,
    readOnly,
    onBlur,
    onKeyDown,
    onInvalid,
    "aria-label": ariaLabel,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
  } = allProps;
  const isRange = mode === "range";
  const generatedId = React.useId();
  const id = idProp ?? generatedId;
  const labels = { ...LABELS[locale], ...labelsProp };
  const limits: DateLimits = { min, max, isDateDisabled };
  const dir = locale === "fa" ? "rtl" : "ltr";

  const fromRef = React.useRef<HTMLInputElement>(null);
  const toRef = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => fromRef.current!, []);

  const [internalValue, setInternalValue] = React.useState(() => toRange(defaultValue));
  const value = valueProp !== undefined ? toRange(valueProp) : internalValue;
  const [draft, setDraft] = React.useState<Record<DateField, string> | null>(null);
  const [blurred, setBlurred] = React.useState<Record<DateField, boolean>>({ from: false, to: false });
  const [caret, setCaret] = React.useState<{ field: DateField; position: number } | null>(null);
  const [open, setOpen] = React.useState(false);

  const formatted = { from: formatJalali(value.from), to: isRange ? formatJalali(value.to) : "" };
  const draftResult = draft && resolveDateTexts(draft, limits);
  const isDraftCurrent = draftResult?.value.from === value.from && draftResult.value.to === (isRange ? value.to : null);
  const texts = draft && isDraftCurrent ? draft : formatted;
  const problems = isDraftCurrent && draftResult ? draftResult.problems : { from: null, to: null };

  const describeProblem = (field: DateField): string | null => {
    const kind = problems[field]?.kind;
    if (!kind) return null;
    if (kind === "min" || kind === "max") return labels[kind](`\u2066${formatJalali(limits[kind], locale)}\u2069`);
    return labels[kind];
  };
  const reasons = { from: describeProblem("from"), to: describeProblem("to") };
  const isShown = (field: DateField) => Boolean(problems[field] && (blurred[field] || problems[field].isFinished));
  const message = (isShown("from") && reasons.from) || (isShown("to") && reasons.to) || null;

  React.useEffect(() => {
    fromRef.current?.setCustomValidity(reasons.from ?? "");
    toRef.current?.setCustomValidity(reasons.to ?? "");
  }, [reasons.from, reasons.to]);

  React.useLayoutEffect(() => {
    const input = caret?.field === "to" ? toRef.current : fromRef.current;
    if (caret && input && document.activeElement === input) input.setSelectionRange(caret.position, caret.position);
  }, [caret]);

  const defaultRange = toRange(defaultValue);
  React.useEffect(() => {
    const owner = fromRef.current?.form;
    if (!owner) return;
    const handleReset = () => {
      setInternalValue({ from: defaultRange.from, to: defaultRange.to });
      setDraft(null);
      setBlurred({ from: false, to: false });
    };
    owner.addEventListener("reset", handleReset);
    return () => owner.removeEventListener("reset", handleReset);
  }, [defaultRange.from, defaultRange.to]);

  const commit = (next: JalaliDateRange) => {
    if (next.from === value.from && next.to === value.to) return;
    setInternalValue(next);
    (onValueChange as ((value: JalaliDateRange | string | null) => void) | undefined)?.(isRange ? next : next.from);
  };

  const handleChange = (field: DateField) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value: text, selectionStart } = event.target;
    const next = { ...texts, [field]: cleanDateText(text) };
    setCaret({ field, position: cleanDateText(text.slice(0, selectionStart ?? text.length)).length });
    setDraft(next);
    setBlurred((current) => ({ ...current, [field]: false }));
    commit(resolveDateTexts(next, limits).value);
  };

  const handleBlur = (field: DateField) => (event: React.FocusEvent<HTMLInputElement>) => {
    setBlurred((current) => ({ ...current, [field]: true }));
    if (draft && !problems[field]) setDraft({ ...texts, [field]: formatJalali(value[field]) });
    onBlur?.(event);
  };

  const finish = (next: JalaliDateRange, close: boolean) => {
    setDraft(null);
    setBlurred({ from: false, to: false });
    commit(next);
    if (close) setOpen(false);
  };

  const handlePick = (day: string) => {
    if (!isRange) return finish({ from: day, to: null }, true);
    const next = pickRangeDay(value, day);
    finish(next, next.to !== null);
  };

  const longDate = [value.from, isRange ? value.to : null]
    .filter((iso): iso is string => iso !== null)
    .map((iso) => formatJalaliLong(iso, locale))
    .join(` ${labels.rangeSeparator} `);
  const longDateId = `${id}-long`;
  const messageId = `${id}-message`;
  const canOpen = !disabled && !readOnly;

  const field = (key: DateField) => (
    <input
      {...props}
      ref={key === "from" ? fromRef : toRef}
      id={key === "from" ? id : `${id}-to`}
      form={form}
      type="text"
      inputMode="numeric"
      autoComplete={props.autoComplete ?? "off"}
      dir="ltr"
      disabled={disabled}
      readOnly={readOnly}
      placeholder={placeholder ?? toLocaleDigits("1405/10/06", locale)}
      value={toLocaleDigits(texts[key], locale)}
      aria-label={isRange ? labels[key] : ariaLabel}
      aria-labelledby={isRange ? undefined : labelledBy}
      aria-invalid={ariaInvalid ?? (isShown(key) ? true : undefined)}
      aria-describedby={
        [describedBy, showLongDate && longDate && longDateId, message && messageId].filter(Boolean).join(" ") ||
        undefined
      }
      onChange={handleChange(key)}
      onBlur={handleBlur(key)}
      onInvalid={(event) => {
        setBlurred((current) => ({ ...current, [key]: true }));
        onInvalid?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "ArrowDown" || event.defaultPrevented || !canOpen) return;
        event.preventDefault();
        setOpen(true);
      }}
      className={cn(
        "h-full w-full min-w-0 flex-1 bg-transparent px-3 text-base tabular-nums text-foreground outline-none sm:fine:text-sm",
        "placeholder:text-muted-foreground disabled:cursor-not-allowed",
        locale === "fa" ? "text-end" : "text-start",
      )}
    />
  );

  return (
    <div
      dir={dir}
      role={isRange ? "group" : undefined}
      aria-label={isRange ? ariaLabel : undefined}
      aria-labelledby={isRange ? labelledBy : undefined}
      className={cn("grid gap-1.5", className)}
    >
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Anchor asChild>
          <div
            className={cn(
              "flex h-9 w-full items-center rounded-md border border-input bg-background shadow-sm coarse:min-h-11",
              "transition-[border-color,box-shadow] duration-fast ease-signature",
              "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
              "has-[[aria-invalid=true]]:border-destructive-text has-[[aria-invalid=true]]:focus-within:ring-destructive-text",
              disabled && "cursor-not-allowed opacity-50",
            )}
          >
            {field("from")}
            {isRange && (
              <>
                <span aria-hidden="true" className="shrink-0 text-sm text-muted-foreground">
                  {labels.rangeSeparator}
                </span>
                {field("to")}
              </>
            )}
            <PopoverPrimitive.Trigger
              type="button"
              disabled={!canOpen}
              aria-label={labels.open}
              className={cn(
                "inline-flex w-9 shrink-0 items-center justify-center self-stretch rounded-md text-muted-foreground coarse:w-11",
                "transition-colors duration-fast ease-signature hover:text-foreground focus:outline-none focus-visible:bg-muted focus-visible:text-foreground",
                "disabled:pointer-events-none",
              )}
            >
              <CalendarDays aria-hidden="true" className="size-4" />
            </PopoverPrimitive.Trigger>
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            dir={dir}
            align="start"
            sideOffset={4}
            collisionPadding={8}
            aria-label={labels.calendar}
            className={cn(
              "z-50 max-h-[var(--radix-popover-content-available-height)] w-[calc(100vw-1rem)] max-w-[18.5rem] overflow-y-auto overscroll-contain coarse:max-w-[21rem]",
              "origin-[var(--radix-popover-content-transform-origin)] rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-md outline-none",
              "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
              "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-fast ease-signature",
            )}
          >
            <Calendar
              mode={mode}
              value={value}
              locale={locale}
              labels={labels}
              limits={limits}
              onPick={handlePick}
              onClear={() => finish(EMPTY, true)}
            />
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
      {showLongDate && (
        <p id={longDateId} className="min-h-[var(--leading-xs)] text-xs text-muted-foreground">
          {longDate}
        </p>
      )}
      {message && (
        <p id={messageId} role="alert" className="text-xs text-destructive-text">
          {message}
        </p>
      )}
      {name && isRange && (
        <>
          <input type="hidden" name={`${name}.from`} form={form} disabled={disabled} value={value.from ?? ""} />
          <input type="hidden" name={`${name}.to`} form={form} disabled={disabled} value={value.to ?? ""} />
        </>
      )}
      {name && !isRange && (
        <input type="hidden" name={name} form={form} disabled={disabled} value={value.from ?? ""} />
      )}
    </div>
  );
});
JalaliDatePicker.displayName = "JalaliDatePicker";

export { JalaliDatePicker, type JalaliDatePickerLabels, type JalaliDatePickerProps, type JalaliDateRange };
