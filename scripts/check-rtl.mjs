#!/usr/bin/env node
/**
 * Regression check: components and the docs app must use Tailwind's logical
 * CSS properties, never physical left/right ones.
 *
 * Audited, intentional exceptions (not flagged):
 * - `data-[side=left]` / `data-[side=right]` match Radix's own `data-side`
 *   attribute, which is always physical and unrelated to text direction.
 * - `slide-in-from-left` / `slide-out-to-right` and friends
 *   (tailwindcss-animate) are physical by construction and must be paired
 *   with an `rtl:` override (not verified here; see CONTRIBUTING.md).
 *
 * A class may follow whitespace, a quote, a variant prefix (`sm:`), `!` or a
 * leading `-`. The exceptions never do, so they do not match.
 *
 * Run: node scripts/check-rtl.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const REPO = path.join(import.meta.dirname, "..");
const ROOTS = ["packages/registry/components", "apps/docs/src"].map((root) => path.join(REPO, root));

const START = "(?<=[\\s\"'`,(:!])-?";
const VALUE = "(?:\\d|px|full|auto|\\[)";
const END = "(?=[\\s\"'`)\\]]|$)";

const rule = (name, pattern) => ({ name, re: new RegExp(START + pattern, "g") });

const RULES = [
  rule("ml-* (use ms-*)", `ml-${VALUE}`),
  rule("mr-* (use me-*)", `mr-${VALUE}`),
  rule("pl-* (use ps-*)", `pl-${VALUE}`),
  rule("pr-* (use pe-*)", `pr-${VALUE}`),
  rule("left-* (use start-*)", `left-${VALUE}`),
  rule("right-* (use end-*)", `right-${VALUE}`),
  rule("text-left (use text-start)", `text-left${END}`),
  rule("text-right (use text-end)", `text-right${END}`),
  rule("rounded-l (use rounded-s)", `rounded-l(?:-|${END})`),
  rule("rounded-r (use rounded-e)", `rounded-r(?:-|${END})`),
  rule("rounded-tl/tr/bl/br (use rounded-ss/se/es/ee)", `rounded-(?:tl|tr|bl|br)(?:-|${END})`),
  rule("border-l (use border-s)", `border-l(?:-|${END})`),
  rule("border-r (use border-e)", `border-r(?:-|${END})`),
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

for (const file of ROOTS.flatMap(walk)) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      for (const match of line.matchAll(rule.re)) {
        violations++;
        console.error(`${path.relative(process.cwd(), file)}:${i + 1}: ${rule.name}: "${match[0]}"`);
      }
    }
  });
}

if (violations > 0) {
  console.error(`\n${violations} physical left/right class(es) found. Use logical properties, see CONTRIBUTING.md.`);
  process.exit(1);
} else {
  console.log("check:rtl passed: no physical left/right classes found in packages/registry/components or apps/docs/src.");
}
