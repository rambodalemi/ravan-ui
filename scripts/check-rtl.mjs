#!/usr/bin/env node
/**
 * Regression check: every class in packages/registry/components must use
 * Tailwind's logical CSS properties, never physical left/right ones.
 *
 * Audited, intentional exceptions (not flagged):
 * - `data-[side=left]` / `data-[side=right]` — Radix's own `data-side`
 *   attribute, always physical (Popper-computed), unrelated to text direction.
 * - `slide-in-from-left` / `slide-in-from-right` / `slide-out-to-left` /
 *   `slide-out-to-right` (tailwindcss-animate) — physical by construction,
 *   must be paired with an `rtl:` override elsewhere on the same class list
 *   (not verified here; see CONTRIBUTING.md for the manual-review checklist).
 *
 * These are excluded by requiring a trailing Tailwind value (digit, `/`,
 * `[`, or a known size word) after `left-`/`right-`, which neither
 * `data-[side=left]` nor the animate utilities have.
 *
 * Run: node scripts/check-rtl.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(import.meta.dirname, "..", "packages", "registry", "components");

const RULES = [
  { name: "ml-* (use ms-*)", re: /(?<=[\s"'`,(])ml-(?:\d|px|auto|\[)/g },
  { name: "mr-* (use me-*)", re: /(?<=[\s"'`,(])mr-(?:\d|px|auto|\[)/g },
  { name: "pl-* (use ps-*)", re: /(?<=[\s"'`,(])pl-(?:\d|px|\[)/g },
  { name: "pr-* (use pe-*)", re: /(?<=[\s"'`,(])pr-(?:\d|px|\[)/g },
  { name: "left-* (use start-*)", re: /(?<=[\s"'`,(])left-(?:\d|px|full|auto|\[)/g },
  { name: "right-* (use end-*)", re: /(?<=[\s"'`,(])right-(?:\d|px|full|auto|\[)/g },
  { name: "text-left (use text-start)", re: /(?<=[\s"'`,(])text-left(?=[\s"'`)])/g },
  { name: "text-right (use text-end)", re: /(?<=[\s"'`,(])text-right(?=[\s"'`)])/g },
  { name: "rounded-l-* (use rounded-s-*)", re: /(?<=[\s"'`,(])rounded-l-/g },
  { name: "rounded-r-* (use rounded-e-*)", re: /(?<=[\s"'`,(])rounded-r-/g },
  { name: "border-l-* (use border-s-*)", re: /(?<=[\s"'`,(])border-l-(?:\d|\[)/g },
  { name: "border-r-* (use border-e-*)", re: /(?<=[\s"'`,(])border-r-(?:\d|\[)/g },
];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else if (entry.endsWith(".tsx") || entry.endsWith(".ts")) out.push(full);
  }
  return out;
}

let violations = 0;

for (const file of walk(ROOT)) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      const match = rule.re.exec(line);
      if (match) {
        violations++;
        console.error(`${path.relative(process.cwd(), file)}:${i + 1}: ${rule.name} — "${match[0]}"`);
      }
    }
  });
}

if (violations > 0) {
  console.error(`\n${violations} physical left/right class(es) found. Use logical properties — see CONTRIBUTING.md.`);
  process.exit(1);
} else {
  console.log("check:rtl passed — no physical left/right classes found in packages/registry/components.");
}
