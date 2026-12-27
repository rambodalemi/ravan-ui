"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@ravan-ui/registry/button";
import { Input } from "@ravan-ui/registry/input";
import { IranianPhoneInput } from "@ravan-ui/registry/iranian-phone-input";
import { todayIso } from "@ravan-ui/registry/jalali-date-picker/jalali-date";
import { JalaliDatePicker } from "@ravan-ui/registry/jalali-date-picker";
import { PersianNumberInput } from "@ravan-ui/registry/persian-number-input";
import { TomanInput } from "@ravan-ui/registry/toman-input";
import type { PersianLocale } from "@/lib/persian";

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

export function ParcelForm() {
  const t = useTranslations("home.form");
  const locale = useLocale() as PersianLocale;
  const [today] = useState(todayIso);
  const [submitted, setSubmitted] = useState<Record<string, string> | null>(null);

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entries = [...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value)]);
    setSubmitted(Object.fromEntries(entries));
  };

  return (
    <div className="rounded-lg border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6">
      <h2 className="font-display text-lg font-semibold">{t("title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("lead")}</p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
        <Field id="recipient" label={t("recipient")}>
          <Input id="recipient" name="recipient" autoComplete="off" placeholder={t("recipientPlaceholder")} required />
        </Field>
        <Field id="mobile" label={t("mobile")}>
          <IranianPhoneInput id="mobile" name="mobile" locale={locale} autoComplete="off" required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="deliveryDate" label={t("date")}>
            <JalaliDatePicker id="deliveryDate" name="deliveryDate" locale={locale} min={today} required />
          </Field>
          <Field id="weight" label={t("weight")}>
            <PersianNumberInput
              id="weight"
              name="weight"
              locale={locale}
              min={0.5}
              max={30}
              step={0.5}
              maxDecimals={2}
              showSteppers
              required
            />
          </Field>
        </div>
        <Field id="value" label={t("value")}>
          <TomanInput id="value" name="value" locale={locale} min={10_000} required />
        </Field>
        <Button type="submit" className="w-full">
          {t("submit")}
        </Button>
      </form>

      <div role="status" className="mt-5 border-t border-border pt-4">
        <p className="text-sm font-medium">{t("resultTitle")}</p>
        {submitted ? (
          <dl dir="ltr" className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-xs">
            {Object.entries(submitted).map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-muted-foreground">{key}</dt>
                <dd className="break-words">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">{t("resultEmpty")}</p>
        )}
      </div>
    </div>
  );
}
