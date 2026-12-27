"use client";

import * as React from "react";
import {
  caretPosition,
  formatIranianMobile,
  parseIranianMobile,
  readFormattedEdit,
  toLocaleDigits,
  type IranianMobile,
  type PersianLocale,
} from "@/lib/persian";
import { cn } from "@/lib/utils";

const MESSAGES: Record<PersianLocale, { incomplete: string; invalid: string }> = {
  fa: {
    incomplete: "شماره موبایل کامل نیست. باید ۱۱ رقم باشد.",
    invalid: "شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.",
  },
  en: {
    incomplete: "The mobile number is incomplete. It needs 11 digits.",
    invalid: "A mobile number starts with 09 and has 11 digits.",
  },
};

interface IranianPhoneInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange" | "type" | "dir" | "inputMode"
  > {
  /** E.164, for example "+989121234567", or null until the number is complete. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Called on every edit with the unfinished digits and their validity. */
  onPartialChange?: (state: IranianMobile) => void;
  locale?: PersianLocale;
  messages?: Partial<{ incomplete: string; invalid: string }>;
}

const IranianPhoneInput = React.forwardRef<HTMLInputElement, IranianPhoneInputProps>(
  (
    {
      value: valueProp,
      defaultValue = null,
      onValueChange,
      onPartialChange,
      locale = "fa",
      messages: messagesProp,
      placeholder = toLocaleDigits("0912 123 4567", locale),
      name,
      form,
      id: idProp,
      className,
      disabled,
      onBlur,
      onInvalid,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const id = idProp ?? generatedId;
    const messageId = `${id}-message`;
    const messages = { ...MESSAGES[locale], ...messagesProp };
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current!, []);

    const [internalValue, setInternalValue] = React.useState<string | null>(defaultValue);
    const value = valueProp !== undefined ? valueProp || null : internalValue;
    const [draft, setDraft] = React.useState("");
    const [blurred, setBlurred] = React.useState(false);
    const [caret, setCaret] = React.useState<{ afterCaret: number } | null>(null);

    const source = parseIranianMobile(draft).e164 === value ? draft : (value ?? "");
    const state = parseIranianMobile(source);
    const display = formatIranianMobile(source, locale);

    React.useLayoutEffect(() => {
      const input = inputRef.current;
      if (!caret || !input || document.activeElement !== input) return;
      const position = caretPosition(input.value, caret.afterCaret);
      input.setSelectionRange(position, position);
    }, [caret]);

    React.useEffect(() => {
      const owner = inputRef.current?.form;
      if (!owner) return;
      const handleReset = () => {
        setInternalValue(defaultValue);
        setDraft("");
        setBlurred(false);
      };
      owner.addEventListener("reset", handleReset);
      return () => owner.removeEventListener("reset", handleReset);
    }, [defaultValue]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const input = event.target;
      const inputType = (event.nativeEvent as InputEvent).inputType;
      const edit = readFormattedEdit(display, input.value, input.selectionStart ?? input.value.length, inputType);
      setCaret({ afterCaret: edit.afterCaret });

      const next = parseIranianMobile(edit.text);
      const isExtraDigit = inputType === "insertText" && state.isValid && next.partial.length > state.partial.length;
      if (isExtraDigit && !next.isPossible) return;

      setDraft(next.partial.slice(0, 20));
      setBlurred(false);
      onPartialChange?.(next);
      if (next.e164 === value) return;
      setInternalValue(next.e164);
      onValueChange?.(next.e164);
    };

    let reason: string | null = null;
    if (!state.isPossible) reason = messages.invalid;
    else if (state.partial !== "" && !state.isValid) reason = messages.incomplete;
    const message = blurred || !state.isPossible ? reason : null;

    React.useEffect(() => {
      inputRef.current?.setCustomValidity(reason ?? "");
    }, [reason]);

    return (
      <div dir={locale === "fa" ? "rtl" : "ltr"} className={cn("grid gap-1.5", className)}>
        <input
          {...props}
          ref={inputRef}
          id={id}
          form={form}
          type="tel"
          inputMode="tel"
          autoComplete={props.autoComplete ?? "tel"}
          dir="ltr"
          disabled={disabled}
          placeholder={placeholder}
          value={display}
          aria-invalid={ariaInvalid ?? (message ? true : undefined)}
          aria-describedby={[describedBy, message && messageId].filter(Boolean).join(" ") || undefined}
          onChange={handleChange}
          onBlur={(event) => {
            setBlurred(true);
            onBlur?.(event);
          }}
          onInvalid={(event) => {
            setBlurred(true);
            onInvalid?.(event);
          }}
          className={cn(
            "flex h-9 w-full rounded-md border border-input bg-background px-3 text-base tabular-nums text-foreground shadow-sm",
            "transition-[border-color,box-shadow] duration-fast ease-signature sm:fine:text-sm coarse:min-h-11",
            "placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "aria-[invalid=true]:border-destructive-text aria-[invalid=true]:focus-visible:ring-destructive-text",
            locale === "fa" ? "text-end" : "text-start",
          )}
        />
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
IranianPhoneInput.displayName = "IranianPhoneInput";

export { IranianPhoneInput, type IranianPhoneInputProps };
