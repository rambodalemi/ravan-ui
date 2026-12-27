# Contributing to Ravan UI

This document is the required-reading checklist for anyone adding or editing a
component in `packages/registry`. It exists because Ravan is a copy-into-project
system: once a component ships, it gets pasted into hundreds of unrelated
repos, edited by people who never read this file, and never automatically
patched again. The conventions below exist to keep that model from rotting.

## Before you add a component

1. Does it need to exist as a *new* component, or is it a variant of an
   existing one? Prefer adding a `variant`/`size` key over shipping a
   near-duplicate component.
2. Read an existing component in the same family (e.g. read `dialog.tsx`
   before writing another Radix-based overlay) and match its structure —
   don't invent a new pattern for something the registry already solves.

## Variant & size conventions (required)

Every component that exposes visual variants **must** use
[`class-variance-authority`](https://cva.style) with this exact shape:

```ts
import { cva, type VariantProps } from "class-variance-authority";

/** Every cva() axis below must include "default" — see CONTRIBUTING.md "Variant & size conventions". */
type ComponentVariantAxis = Record<string, string> & { default: string };

const fooVariants = cva(baseClasses, {
  variants: {
    variant: {
      default: "...",
      // ...
    } satisfies ComponentVariantAxis,
    size: {
      default: "...",
      // ...
    } satisfies ComponentVariantAxis,
  },
  defaultVariants: { variant: "default", size: "default" },
});
```

Rules this enforces:

- The axis prop is named `variant` and/or `size` — never `type`, `kind`,
  `look`, `appearance`, or a component-specific synonym. A developer who
  learns Button's API should not have to relearn the axis name for Toast.
- Every axis **must** include a `"default"` key, and `defaultVariants` must
  set every axis to `"default"`. `satisfies ComponentVariantAxis` makes this a
  compile-time error, not a convention someone can silently skip.
  **Copy the two-line type declaration into the component file itself —
  do not import it from `packages/registry/lib/variants.ts`.** That file is
  the canonical reference and lives outside `components/`, so it's never
  copied to a consumer's project; a component that imports it will typecheck
  here and then fail to build for every user who runs `ravan-ui add`. See
  `button.tsx`, `toast.tsx`, and `sidebar.tsx`'s `sidebarMenuButtonVariants`
  for the pattern in practice.
- Export the cva result as `<component>Variants` and the prop type via
  `VariantProps<typeof fooVariants>` merged into the component's own props
  interface — don't hand-roll a parallel union type.
- Extra, component-specific keys beyond `default`/`sm`/`lg` (e.g. Button's
  `icon` size) are fine — the constraint only requires the shared `default`
  anchor, not an identical key set everywhere.

Components with no visual variants (Input, Card, Dialog, Tooltip, Tabs) don't
need cva at all — don't add a `variant` prop that only ever has one value.

## Logical properties only — no physical left/right (required)

Every class in every component must use Tailwind's logical CSS properties:
`ms-`/`me-` (not `ml-`/`mr-`), `ps-`/`pe-` (not `pl-`/`pr-`), `start-`/`end-`
(not `left-`/`right-`), `text-start`/`text-end` (not `text-left`/`text-right`),
`border-s`/`border-e` (not `border-l`/`border-r`).

`git grep` for these before opening a PR:

```bash
pnpm run check:rtl
```

It scans `packages/registry/components` and `apps/docs/src`, and also flags
prefixed (`sm:ml-2`), negative (`-ml-2`) and bare (`border-l`, `rounded-r`)
classes. CI runs it (see `.github/workflows/ci.yml`) and fails the build if a
physical class slips in. Known, audited exceptions:

- `data-[side=left]`/`data-[side=right]` selectors matching Radix's own
  `data-side` attribute (Popper-computed, always physical — not a text
  direction concern) — see Select and Tooltip.
- `slide-in-from-left`/`slide-in-from-right` tailwindcss-animate utilities —
  these are physical by construction (the plugin has no logical variant), so
  they must always be paired with an explicit `rtl:` override that swaps the
  direction. See Sidebar's off-canvas panel for the pattern.

**Any `translate-x-*` you add needs a separate look at LTR and RTL.** `transform` is never direction-aware on its own, even when the
element's *position* is set with logical properties. If a logical
`start-*`/`end-*` box needs a translate to center or offset itself, work out
the LTR and RTL cases separately (see `sidebar.tsx`'s `SidebarRail`) and do
not assume a single `-translate-x-1/2` is universally safe. Better still,
avoid the transform: `dialog.tsx` centers with `inset-0` and auto margins,
which needs no override and leaves `transform` free for the open animation.
The check only catches a physical class *name*, never a translate with the
wrong sign, so reason through it by hand every time.

## Persian input and text (required)

- Persian is the default. Every built-in text is a prop with a Persian
  default, and components with several texts take `locale` (`"fa"` or `"en"`)
  plus a `labels` or `messages` override.
- Values handed to the consumer are canonical: Latin digits, a number, E.164
  or an ISO date. Persian digits are for display only. A `name` prop submits
  the canonical value through a hidden input.
- Accept Persian, Arabic and Latin digits, typed or pasted. Never use
  `type="number"`, which rejects the first two.
- No letter-spacing and no `uppercase` on text that can be Persian.
  Letter-spacing breaks the joins between letters.
- Use `tabular-nums` wherever numbers are compared or edited.
- Do not show an error while the text can still become valid.
- Never drop a decimal sign, a minus sign or a comma that is not valid grouping
  and keep the digits after it. Read edits with `readNumberEdit`. Keep the
  text visible, emit `null`, show the error and block form submission.

## Shared helpers: the one import exception

Components stay copy-paste-independent, with one exception:
`packages/registry/lib/persian.ts`. It holds digit, number, text, mobile and
toman helpers that must behave the same everywhere. It is a registry entry
with `type: "lib"`, so `ravan-ui add` copies it next to the project's utils
file. A component that uses it imports `@/lib/persian` and lists `"persian"`
in `registryDependencies`.

Keep that file pure: no React, no dependencies, no DOM. Add a test in
`packages/registry/tests` for every change to it. Do not add a second lib file
to avoid a few repeated lines.

## Tests

```bash
pnpm test
```

Vitest runs `packages/registry/tests` and `packages/cli/tests`. Cover parsing, formatting and value
logic there. Look at layout, focus and motion in a browser, in Persian and
English, light and dark, at 375px and 1280px.

## Accessibility (required)

- Build on the equivalent Radix primitive wherever one exists. Don't hand-roll
  keyboard handling Radix already solved.
- Every component's `meta.json` `a11y` array must end with one entry naming
  the specific prop or DOM structure that is load-bearing for keyboard/screen
  reader behavior, in the form: *"X depends on Y — do not Z without
  re-testing keyboard navigation and screen reader behavior."* This is
  printed by `ravan-ui add` after copying the component, so it reaches users
  who never open the docs site. See any existing `*.meta.json` for the
  pattern — don't skip this because the component "seems simple"; Card and
  Input have the lightest version of this note, explaining why they're safe
  to edit freely, which is itself useful information.

## `"use client"` boundaries (required)

- Add `"use client"` only where it's actually needed: your file uses a hook,
  browser API, or event handler directly. If the component only wraps a
  Radix primitive (which already self-declares `"use client"` in its own
  package) and has no local hooks, leave the directive off — don't cargo-cult
  it onto every file.
- Whatever you decide, write one sentence explaining it in `meta.json`'s
  `clientBoundary` field, so a consumer doesn't have to open the file and
  reason it out themselves. See any existing `*.meta.json` for the two
  patterns ("no use client needed, here's why" vs. "has its own, here's
  why").

## Complex components (table, date picker, charts, etc.)

`data-table`, `jalali-date-picker` and `otp-input` are the current examples.
For every component like them:

- `meta.json` **must** name the underlying library it wraps (e.g.
  `@tanstack/react-table`, a specific charting library) as a top-level
  `underlyingLibrary` field, not just buried in a dependencies array.
- `meta.json`'s `description` **must** state plainly what assembly is still
  required on the consumer's side — column definitions, data fetching,
  pagination wiring, whatever isn't handled out of the box. The point is that
  a user hits this in the docs before they hit it in their own code, not
  after.
- Do not describe a thin wrapper as "full" support for something (e.g. don't
  say "Table" if it's a styled `<table>` with no sorting/filtering — call it
  what it is, or explicitly list what's missing).

## Registry metadata (`registry.json` + `*.meta.json`)

- Add the component to `packages/registry/registry.json` with `type: "ui"` and accurate
  `dependencies` (npm packages) and `registryDependencies` (other components
  in this registry it imports — should be rare, see below).
- Every component gets its own `*.meta.json`: `description`,
  `descriptionFa` (Persian, shown on the Persian docs), `a11y`,
  `i18nKeys`, `usage` (at least one example), `clientBoundary`, and `props`
  where relevant. This file is what both the docs site and AI coding agents
  read — treat it as the component's real documentation, not boilerplate.
- Import Radix from `radix-ui/<primitive>` and list `radix-ui@^1.10.1`, never a
  separate `@radix-ui/react-*` package. Separate packages can bring two copies
  of the direction context, and then `dir="rtl"` is lost.
- Components should not import each other's `.tsx` files. Each one must
  remain copy-paste-independent (the one exception is a component's own
  multi-file set, like `toast.tsx` + `use-toast.ts` + `toaster.tsx`, which
  are always copied together). `lib/persian.ts` is the only shared module,
  see "Shared helpers" above.

## Removing a component from the docs without deleting it

If a component should stop being listed/discoverable (docs sidebar,
`/docs/components`, `ravan-ui list`/`add`) but the source is worth keeping on
disk, remove its entry from `registry.json` only. The `.tsx`/`meta.json`
files and the `package.json` export can stay — `registry.json` is the single
source of truth every surface reads from.

## Reporting a bug found in a copied (already-edited) component

See `.github/ISSUE_TEMPLATE/component-bug-report.yml`. Tag the component
name and the registry version/commit you copied from — since this is a
fork-on-copy distribution model, there's no telemetry telling us a bug
exists in the field; the issue template is the whole mechanism.
