"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import {
  caretPosition,
  formatNumber,
  formatNumberText,
  normalizeNumberText,
  numberToPlainText,
  parseNumber,
  readNumberEdit,
  readRefusedNumber,
  toLocaleDigits,
  type PersianLocale,
} from "@/lib/persian";
import { cn } from "@/lib/utils";

interface PersianNumberInputLabels {
  increment: string;
  decrement: string;
  empty: string;
  negative: string;
  min: (min: number) => string;
  max: (max: number) => string;
  decimals: (maxDecimals: number) => string;
  malformed: string;
}

const LABELS: Record<PersianLocale, PersianNumberInputLabels> = {
  fa: {
    increment: "افزایش",
    decrement: "کاهش",
    empty: "خالی",
    negative: "منفی",
    min: (min) => `عدد نباید کمتر از \u2066${formatNumber(min)}\u2069 باشد.`,
    max: (max) => `عدد نباید بیشتر از \u2066${formatNumber(max)}\u2069 باشد.`,
    decimals: (maxDecimals) =>
      maxDecimals === 0 ? "عدد باید صحیح و بدون ممیز باشد." : `حداکثر ${formatNumber(maxDecimals)} رقم اعشار مجاز است.`,
    malformed: "این متن یک عدد درست نیست.",
  },
  en: {
    increment: "Increase",
    decrement: "Decrease",
    empty: "Empty",
    negative: "minus",
    min: (min) => `Enter ${formatNumber(min, { locale: "en" })} or more.`,
    max: (max) => `Enter ${formatNumber(max, { locale: "en" })} or less.`,
    decimals: (maxDecimals) =>
      maxDecimals === 0 ? "Enter a whole number without decimals." : `Use at most ${maxDecimals} decimal places.`,
    malformed: "This is not a valid number.",
  },
};

function countDecimals(value: number): number {
  return numberToPlainText(value).split(".")[1]?.length ?? 0;
}

/** Adds steps without binary rounding noise and keeps the result inside min and max. */
function stepValue(value: number | null, amount: number, min = -Infinity, max = Infinity): number {
  const base = value ?? 0;
  const decimals = Math.min(100, Math.max(countDecimals(base), countDecimals(amount)));
  const next = Number((base + amount).toFixed(decimals));
  return Math.min(max, Math.max(min, next === 0 ? 0 : next));
}

/** Returns editable number text ("-", "1." and "1.50" included), or null when the edit must be refused. */
function readNumberText(
  text: string,
  { allowNegative, maxDecimals }: { allowNegative: boolean; maxDecimals: number },
): string | null {
  const draft = normalizeNumberText(text).replace(/^(-?)0+(?=\d)/, "$1");
  if (!/^-?\d*(\.\d*)?$/.test(draft)) return null;
  if (draft.startsWith("-") && !allowNegative) return null;
  const [integer = "", fraction] = draft.split(".");
  if (fraction !== undefined && (maxDecimals === 0 || fraction.length > maxDecimals)) return null;
  const value = parseNumber(draft);
  if (value !== null) {
    const exact = `${integer.replace("-", "") || "0"}.${fraction ?? ""}`.replace(/\.?0*$/, "");
    if (numberToPlainText(Math.abs(value)).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "") !== (exact || "0")) {
      const integerOnly = fraction === undefined || /^0*$/.test(fraction);
      if (!integerOnly || !Number.isSafeInteger(value)) return null;
    }
  }
  return draft;
}

interface PersianNumberInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "step" | "dir" | "role"
  > {
  /** The parsed number, or null while empty or unfinished. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Highest number of decimal places. Use 0 for whole numbers. */
  maxDecimals?: number;
  grouping?: boolean;
  showSteppers?: boolean;
  locale?: PersianLocale;
  labels?: Partial<PersianNumberInputLabels>;
  formatValueText?: (value: number) => string;
}

const PersianNumberInput = React.forwardRef<HTMLInputElement, PersianNumberInputProps>(
  (
    {
      value: valueProp,
      defaultValue = null,
      onValueChange,
      min,
      max,
      step = 1,
      maxDecimals = Infinity,
      grouping = true,
      showSteppers = false,
      locale = "fa",
      labels: labelsProp,
      formatValueText,
      name,
      form,
      id: idProp,
      className,
      disabled,
      readOnly,
      onBlur,
      onKeyDown,
      onPaste,
      onInvalid,
      inputMode,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const id = idProp ?? generatedId;
    const messageId = `${id}-message`;
    const labels = { ...LABELS[locale], ...labelsProp };
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current!, []);

    const [internalValue, setInternalValue] = React.useState<number | null>(defaultValue);
    const value = valueProp !== undefined ? valueProp : internalValue;
    const [draft, setDraft] = React.useState("");
    const [refused, setRefused] = React.useState<string | null>(null);
    const [unfinished, setUnfinished] = React.useState(false);
    const [blurred, setBlurred] = React.useState(false);
    const [caret, setCaret] = React.useState<{ afterCaret: number; exact: boolean } | null>(null);
    const pasteStart = React.useRef<number | null>(null);

    const plain = value === null ? "" : numberToPlainText(value);
    const text = parseNumber(draft) === value ? draft || plain : plain;
    const isRefused = refused !== null && value === null;
    const display = isRefused ? toLocaleDigits(refused, locale) : formatNumberText(text, { locale, grouping });
    const allowNegative = min === undefined || min < 0;

    React.useLayoutEffect(() => {
      const input = inputRef.current;
      if (!caret || !input || document.activeElement !== input) return;
      const position = caretPosition(input.value, caret.afterCaret, caret.exact);
      input.setSelectionRange(position, position);
    }, [caret]);

    React.useEffect(() => {
      const owner = inputRef.current?.form;
      if (!owner) return;
      const handleReset = () => {
        setInternalValue(defaultValue);
        setRefused(null);
        setDraft("");
        setBlurred(false);
      };
      owner.addEventListener("reset", handleReset);
      return () => owner.removeEventListener("reset", handleReset);
    }, [defaultValue]);

    const commit = (next: number | null) => {
      if (next === value) return;
      setInternalValue(next);
      onValueChange?.(next);
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const input = event.target;
      const edit = readNumberEdit({
        previous: display,
        next: input.value,
        caret: input.selectionStart ?? input.value.length,
        inputType: (event.nativeEvent as InputEvent).inputType,
        previousRefused: isRefused,
        pasteStart: pasteStart.current,
        commaIsDecimal: maxDecimals > 0,
      });
      pasteStart.current = null;
      setCaret({ afterCaret: edit.afterCaret, exact: edit.commas !== "grouping" });
      const next = edit.commas === "grouping" ? readNumberText(edit.text, { allowNegative, maxDecimals }) : null;
      if (next === null) {
        const refusedText = readRefusedNumber(edit.text);
        if (refusedText === null) return;
        setRefused(refusedText);
        setUnfinished(edit.commas === "unfinished");
        setBlurred(false);
        setDraft("");
        commit(null);
        return;
      }
      setRefused(null);
      setDraft(next);
      setBlurred(false);
      commit(parseNumber(next));
    };

    const stepBy = (amount: number) => {
      if (disabled || readOnly || isRefused) return;
      const next = stepValue(value, amount, min, max);
      setDraft("");
      setBlurred(false);
      setCaret({ afterCaret: 0, exact: false });
      commit(next);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const amount = { ArrowUp: step, ArrowDown: -step, PageUp: step * 10, PageDown: -step * 10 }[event.key];
      if (amount === undefined) return;
      event.preventDefault();
      stepBy(amount);
    };

    const explainRefusal = (refusedText: string) => {
      const normalized = normalizeNumberText(refusedText);
      if (!/^-?\d*(\.\d*)?$/.test(normalized)) return labels.malformed;
      if (normalized.startsWith("-") && !allowNegative) return labels.min(min ?? 0);
      const fraction = normalized.split(".")[1];
      if (fraction !== undefined && (maxDecimals === 0 || fraction.length > maxDecimals)) return labels.decimals(maxDecimals);
      return labels.malformed;
    };

    let reason: string | null = null;
    if (isRefused) reason = explainRefusal(refused);
    else if (value !== null && min !== undefined && value < min) reason = labels.min(min);
    else if (value !== null && max !== undefined && value > max) reason = labels.max(max);
    const message = blurred || (isRefused && !unfinished) ? reason : null;

    React.useEffect(() => {
      inputRef.current?.setCustomValidity(reason ?? "");
    }, [reason]);

    const describeValue = (current: number) => {
      if (formatValueText) return formatValueText(current);
      const magnitude = formatNumber(Math.abs(current), { locale });
      return current < 0 ? `${labels.negative} ${magnitude}` : magnitude;
    };

    const stepper = (amount: number, label: string, icon: React.ReactNode, atLimit: boolean) => (
      <button
        type="button"
        tabIndex={-1}
        aria-label={label}
        aria-controls={id}
        disabled={disabled || readOnly || isRefused || atLimit}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") event.preventDefault();
        }}
        onClick={() => stepBy(amount)}
        className={cn(
          "inline-flex w-9 shrink-0 items-center justify-center self-stretch border-s border-border text-muted-foreground",
          "transition-colors duration-fast ease-signature hover:bg-muted hover:text-foreground active:bg-border",
          "disabled:pointer-events-none disabled:opacity-40 coarse:w-11 [&_svg]:size-4",
        )}
      >
        {icon}
      </button>
    );

    return (
      <div dir={locale === "fa" ? "rtl" : "ltr"} className={cn("grid gap-1.5", className)}>
        <div
          className={cn(
            "flex h-9 w-full items-center rounded-md border border-input bg-background shadow-sm coarse:min-h-11",
            "transition-[border-color,box-shadow] duration-fast ease-signature",
            "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
            "has-[[aria-invalid=true]]:border-destructive-text has-[[aria-invalid=true]]:focus-within:ring-destructive-text",
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <input
            {...props}
            ref={inputRef}
            id={id}
            form={form}
            type="text"
            role="spinbutton"
            inputMode={inputMode ?? (min !== undefined && min >= 0 ? (maxDecimals === 0 ? "numeric" : "decimal") : "text")}
            autoComplete={props.autoComplete ?? "off"}
            dir="ltr"
            disabled={disabled}
            readOnly={readOnly}
            value={display}
            aria-valuenow={value ?? undefined}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuetext={isRefused ? display : value === null ? labels.empty : describeValue(value)}
            aria-invalid={ariaInvalid ?? (message ? true : undefined)}
            aria-describedby={[describedBy, message && messageId].filter(Boolean).join(" ") || undefined}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onPaste={(event) => {
              onPaste?.(event);
              pasteStart.current = event.defaultPrevented ? null : event.currentTarget.selectionStart;
            }}
            onBlur={(event) => {
              setDraft("");
              setBlurred(true);
              onBlur?.(event);
            }}
            onInvalid={(event) => {
              setBlurred(true);
              onInvalid?.(event);
            }}
            className={cn(
              "h-full w-full min-w-0 flex-1 bg-transparent px-3 text-base tabular-nums text-foreground outline-none sm:fine:text-sm",
              "placeholder:text-muted-foreground disabled:cursor-not-allowed",
              locale === "fa" ? "text-end" : "text-start",
            )}
          />
          {showSteppers && (
            <>
              {stepper(-step, labels.decrement, <Minus />, value !== null && min !== undefined && value <= min)}
              {stepper(step, labels.increment, <Plus />, value !== null && max !== undefined && value >= max)}
            </>
          )}
        </div>
        {message && (
          <p id={messageId} role="alert" className="text-xs text-destructive-text">
            {message}
          </p>
        )}
        {name && <input type="hidden" name={name} form={form} disabled={disabled} value={plain} />}
      </div>
    );
  },
);
PersianNumberInput.displayName = "PersianNumberInput";

export {
  PersianNumberInput,
  readNumberText,
  stepValue,
  type PersianNumberInputLabels,
  type PersianNumberInputProps,
};
