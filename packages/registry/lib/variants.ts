/**
 * Canonical definition of the type constraint every cva() variant axis in
 * this registry must satisfy — see CONTRIBUTING.md "Variant & size
 * conventions" for the full rationale.
 *
 * This file is intentionally NOT imported by any component: components in
 * this registry must stay copy-paste-independent (a consumer's project never
 * gets packages/registry/lib/, only packages/registry/components/), so each
 * component instead redeclares this exact type inline as a local
 * `ComponentVariantAxis` right above its cva() call. Keep any change here in
 * sync with those inline copies (button.tsx, toast.tsx, sidebar.tsx).
 */
export type ComponentVariantAxis = Record<string, string> & { default: string };
