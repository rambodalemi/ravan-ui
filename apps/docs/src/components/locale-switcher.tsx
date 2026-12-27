"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LABELS: Record<string, { text: string; name: string }> = {
  fa: { text: "فا", name: "فارسی" },
  en: { text: "EN", name: "English" },
};

export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex items-center gap-1 rounded-md border border-input p-0.5">
      {routing.locales.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => router.replace(pathname, { locale: code })}
          className={cn(
            "inline-flex min-w-8 items-center justify-center rounded-sm px-2 py-1 text-xs font-medium coarse:min-h-10 coarse:min-w-10 transition-colors duration-fast ease-signature",
            "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            code === locale
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
          lang={code}
          aria-label={LABELS[code]?.name}
          aria-pressed={code === locale}
        >
          {LABELS[code]?.text}
        </button>
      ))}
    </div>
  );
}
