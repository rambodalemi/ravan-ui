"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function DocsHeading({ children }: { children: React.ReactNode }) {
  return <h1 className="font-display text-3xl font-semibold text-foreground">{children}</h1>;
}

export function DocsLead({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 max-w-xl text-muted-foreground">{children}</p>;
}

export function DocsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
      <div className="mt-3 space-y-3 text-sm text-muted-foreground">{children}</div>
    </section>
  );
}

export function CodeBlock({ code, className }: { code: string; className?: string }) {
  const t = useTranslations("common");
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable (insecure context or denied permission) — fail silently.
    }
  }

  return (
    <div dir="ltr" className="relative">
      <pre
        className={cn(
          "overflow-x-auto rounded-md border border-border bg-muted p-4 pe-14 text-start font-mono text-xs text-foreground",
          className,
        )}
      >
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? t("copied") : t("copyCode")}
        className={cn(
          "absolute end-2 top-2 inline-flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground coarse:end-1 coarse:top-1 coarse:size-11",
          "transition-colors duration-fast ease-signature",
          "hover:bg-background hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}
