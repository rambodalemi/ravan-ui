"use client";

import * as React from "react";
import {
  caretPosition,
  formatNumber,
  formatNumberText,
  normalizeNumberText,
  readNumberEdit,
  readRefusedNumber,
  toLocaleDigits,
  tomanToRial,
  tomanToWords,
  type PersianLocale,
} from "@/lib/persian";
import { cn } from "@/lib/utils";

interface TomanInputMessages {
  min: (min: number) => string;
  max: (max: number) => string;
  notWhole: string;
  invalidPaste: string;
  tooLarge: string;
}

const MESSAGES: Record<PersianLocale, TomanInputMessages> = {
  fa: {
    min: (min) => `مبلغ نباید کمتر از ${formatNumber(min)} تومان باشد.`,
    max: (max) => `مبلغ نباید بیشتر از ${formatNumber(max)} تومان باشد.`,
    notWhole: "فقط رقم بنویسید. مبلغ به تومان ممیز و علامت منفی ندارد.",
    invalidPaste: "متن چسبانده‌شده مبلغ صحیحی به تومان نیست.",
    tooLarge: "این مبلغ بزرگ‌تر از حد مجاز است.",
  },
  en: {
    min: (min) => `Enter at least ${formatNumber(min, { locale: "en" })} toman.`,
    max: (max) => `Enter at most ${formatNumber(max, { locale: "en" })} toman.`,
    notWhole: "Use digits only. An amount in toman has no decimals or minus sign.",
    invalidPaste: "The pasted text is not a whole amount in toman.",
    tooLarge: "This amount is too large.",
  },
};

type EditProblem = "invalid" | "tooLarge";

const removeUnit = (text: string) => text.replace(/تومان|toman/gi, "");

/** Reads edited text as Latin digits. Rejects fractions, signs, other units and unsafe integers. */
function readTomanText(text: string): { digits: string } | { problem: EditProblem } {
  const digits = normalizeNumberText(removeUnit(text)).replace(/^0+(?=\d)/, "");
  if (!/^\d*$/.test(digits)) return { problem: "invalid" };
  if (digits !== "" && !Number.isSafeInteger(Number(digits))) return { problem: "tooLarge" };
  return { digits };
}

interface TomanInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "dir" | "inputMode"
  > {
  /** Whole toman, or null when empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  locale?: PersianLocale;
  suffix?: string;
  showWords?: boolean;
  formatWords?: (value: number) => string;
  messages?: Partial<TomanInputMessages>;
}

const TomanInput = React.forwardRef<HTMLInputElement, TomanInputProps>(
  (
    {
      value: valueProp,
      defaultValue = null,
      onValueChange,
      min,
      max,
      locale = "fa",
      suffix = locale === "fa" ? "تومان" : "toman",
      showWords = true,
      formatWords,
      messages: messagesProp,
      name,
      form,
      id: idProp,
      className,
      disabled,
      onBlur,
      onPaste,
      onInvalid,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const id = idProp ?? generatedId;
    const messages = { ...MESSAGES[locale], ...messagesProp };
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current!, []);

    const [internalValue, setInternalValue] = React.useState<number | null>(defaultValue);
    const value = valueProp !== undefined ? valueProp : internalValue;
    const [refused, setRefused] = React.useState<string | null>(null);
    const [unfinished, setUnfinished] = React.useState(false);
    const [blurred, setBlurred] = React.useState(false);
    const [problem, setProblem] = React.useState<EditProblem | null>(null);
    const [caret, setCaret] = React.useState<{ afterCaret: number; exact: boolean } | null>(null);
    const pasteStart = React.useRef<number | null>(null);

    const isRefused = refused !== null && value === null;
    let display = value === null ? "" : formatNumberText(String(value), { locale });
    if (isRefused) display = toLocaleDigits(refused, locale);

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
        setBlurred(false);
        setProblem(null);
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
      });
      const wasPasted = pasteStart.current !== null;
      pasteStart.current = null;
      setCaret({ afterCaret: edit.afterCaret, exact: edit.commas !== "grouping" });

      const result: ReturnType<typeof readTomanText> =
        edit.commas === "grouping" ? readTomanText(edit.text) : { problem: "invalid" };
      if ("problem" in result) {
        const draft = result.problem === "invalid" ? readRefusedNumber(removeUnit(edit.text)) : null;
        if (draft !== null) {
          setRefused(draft);
          setUnfinished(edit.commas === "unfinished");
          setBlurred(false);
          setProblem(null);
          commit(null);
          return;
        }
        setProblem(result.problem === "tooLarge" || wasPasted ? result.problem : null);
        return;
      }
      setRefused(null);
      setProblem(null);
      setBlurred(false);
      commit(result.digits === "" ? null : Number(result.digits));
    };

    let reason: string | null = null;
    if (isRefused) reason = messages.notWhole;
    else if (value !== null && min !== undefined && value < min) reason = messages.min(min);
    else if (value !== null && max !== undefined && value > max) reason = messages.max(max);

    let message = blurred || (isRefused && !unfinished) ? reason : null;
    if (problem) message = problem === "tooLarge" ? messages.tooLarge : messages.invalidPaste;

    React.useEffect(() => {
      inputRef.current?.setCustomValidity(reason ?? "");
    }, [reason]);

    const words = showWords && value !== null ? (formatWords ?? ((amount) => tomanToWords(amount, locale)))(value) : null;
    const suffixId = `${id}-suffix`;
    const wordsId = `${id}-words`;
    const messageId = `${id}-message`;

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
            inputMode="numeric"
            autoComplete={props.autoComplete ?? "off"}
            dir="ltr"
            disabled={disabled}
            value={display}
            aria-invalid={ariaInvalid ?? (message ? true : undefined)}
            aria-describedby={
              [describedBy, words ? wordsId : suffixId, message && messageId].filter(Boolean).join(" ") || undefined
            }
            onChange={handleChange}
            onPaste={(event) => {
              onPaste?.(event);
              pasteStart.current = event.defaultPrevented ? null : event.currentTarget.selectionStart;
            }}
            onBlur={(event) => {
              setBlurred(true);
              if (problem === "invalid") setProblem(null);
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
          <span id={suffixId} className="shrink-0 select-none pe-3 text-sm text-muted-foreground">
            {suffix}
          </span>
        </div>
        {showWords && (
          <p id={wordsId} className="min-h-[var(--leading-xs)] text-xs text-muted-foreground">
            {words}
          </p>
        )}
        {message && (
          <p id={messageId} role="alert" className="text-xs text-destructive-text">
            {message}
          </p>
        )}
        {name && <input type="hidden" name={name} form={form} disabled={disabled} value={value ?? ""} />}
      </div>
    );
  },
);
TomanInput.displayName = "TomanInput";

export { TomanInput, readTomanText, tomanToRial, type TomanInputMessages, type TomanInputProps };
