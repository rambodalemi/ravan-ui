"use client";

import * as React from "react";
import { OTPInput as OTPInputPrimitive } from "input-otp";
import { toLatinDigits, toLocaleDigits, type PersianLocale } from "@/lib/persian";
import { cn } from "@/lib/utils";

const ANY_DIGITS = "^[0-9\u06F0-\u06F9\u0660-\u0669]+$";

/** Finds a code in pasted text: bare digits up to the length, or the one number of that length in a message. */
function extractOtp(text: string, length: number): string | null {
  const latin = toLatinDigits(text);
  const bare = latin.replace(/[\s\u200B-\u200F\u202A-\u202E\u2066-\u2069-]/g, "");
  if (/^\d+$/.test(bare)) return bare.length <= length ? bare : null;
  const matches = new Set((latin.match(/\d+/g) ?? []).filter((run) => run.length === length));
  return matches.size === 1 ? [...matches][0]! : null;
}

interface OtpInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "onChange" | "maxLength" | "pattern" | "type" | "dir" | "children"
  > {
  /** Latin digits. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called once each time an edit completes the code. */
  onComplete?: (value: string) => void;
  length?: number;
  /** An error state or message. Hidden by the next edit, until this prop changes. */
  error?: React.ReactNode;
  locale?: PersianLocale;
}

const OtpInput = React.forwardRef<HTMLInputElement, OtpInputProps>(
  (
    {
      value: valueProp,
      defaultValue = "",
      onValueChange,
      onComplete,
      length = 6,
      error,
      locale = "fa",
      id: idProp,
      className,
      disabled,
      readOnly,
      "aria-label": ariaLabel,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const id = idProp ?? generatedId;
    const errorId = `${id}-error`;
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current!, []);

    const [internalValue, setInternalValue] = React.useState(() => toLatinDigits(defaultValue).slice(0, length));
    const value = valueProp !== undefined ? toLatinDigits(valueProp).slice(0, length) : internalValue;

    const [seenError, setSeenError] = React.useState(error);
    const [dismissed, setDismissed] = React.useState(false);
    if (seenError !== error) {
      setSeenError(error);
      setDismissed(false);
    }
    const shownError = dismissed ? null : error;

    React.useEffect(() => {
      const owner = inputRef.current?.form;
      if (!owner) return;
      const handleReset = () => {
        setInternalValue(toLatinDigits(defaultValue).slice(0, length));
        setDismissed(true);
      };
      owner.addEventListener("reset", handleReset);
      return () => owner.removeEventListener("reset", handleReset);
    }, [defaultValue, length]);

    const handleChange = (text: string) => {
      const next = toLatinDigits(text);
      if (readOnly || next === value) return;
      setInternalValue(next);
      setDismissed(true);
      onValueChange?.(next);
      if (next.length === length) onComplete?.(next);
    };

    const handlePaste = (event: React.ClipboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (disabled || readOnly) return;
      const code = extractOtp(event.clipboardData.getData("text/plain"), length);
      if (code) handleChange(code);
    };

    const defaultLabel = locale === "fa" ? `کد تأیید ${toLocaleDigits(length)} رقمی` : `${length}-digit verification code`;

    return (
      <div dir={locale === "fa" ? "rtl" : "ltr"} className={cn("grid gap-1.5", className)}>
        <div dir="ltr" onPasteCapture={handlePaste} className="max-w-full justify-self-start">
          <OTPInputPrimitive
            {...props}
            ref={inputRef}
            id={id}
            maxLength={length}
            value={value}
            onChange={handleChange}
            pattern={ANY_DIGITS}
            inputMode="numeric"
            autoComplete="one-time-code"
            disabled={disabled}
            readOnly={readOnly}
            aria-label={ariaLabel ?? (labelledBy || idProp ? undefined : defaultLabel)}
            aria-labelledby={labelledBy}
            aria-invalid={ariaInvalid ?? (shownError ? true : undefined)}
            aria-describedby={[describedBy, shownError && errorId].filter(Boolean).join(" ") || undefined}
            containerClassName={cn("flex items-center gap-2", disabled && "opacity-50")}
            render={({ slots }) =>
              slots.map((slot, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  data-active={slot.isActive || undefined}
                  className={cn(
                    "relative flex h-11 w-10 min-w-0 shrink items-center justify-center rounded-md border border-input bg-background",
                    "text-lg font-medium tabular-nums text-foreground shadow-sm transition-[border-color,box-shadow] duration-fast ease-signature",
                    shownError && "border-destructive-text",
                    slot.isActive && "z-10 border-ring ring-2 ring-ring",
                    slot.isActive && shownError && "border-destructive-text ring-destructive-text",
                  )}
                >
                  {slot.char === null ? null : toLocaleDigits(slot.char, locale)}
                  {slot.hasFakeCaret && (
                    <span className="h-5 w-px animate-pulse bg-foreground motion-reduce:animate-none" />
                  )}
                </div>
              ))
            }
          />
        </div>
        {shownError && (
          <p
            id={errorId}
            role="alert"
            className={cn("text-xs text-destructive-text", shownError === true && "sr-only")}
          >
            {shownError === true ? (locale === "fa" ? "کد نادرست است." : "The code is incorrect.") : shownError}
          </p>
        )}
      </div>
    );
  },
);
OtpInput.displayName = "OtpInput";

export { OtpInput, extractOtp, type OtpInputProps };
