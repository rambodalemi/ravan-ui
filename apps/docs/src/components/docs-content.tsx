"use client";

import { useState } from "react";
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
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function CodeBlock({ code, className }: { code: string; className?: string }) {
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
    <div className="group/code relative">
      <pre
        className={cn(
          "overflow-x-auto rounded-md border border-border bg-secondary p-4 pe-10 text-start text-xs text-secondary-foreground",
          className,
        )}
      >
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Copied" : "Copy code"}
        className={cn(
          "absolute end-2 top-2 inline-flex size-7 items-center justify-center rounded-md text-muted-foreground",
          "opacity-0 transition-opacity duration-fast ease-signature group-hover/code:opacity-100 focus-visible:opacity-100",
          "hover:bg-background hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}
