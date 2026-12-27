export interface ComponentMeta {
  name: string;
  description: string;
  descriptionFa: string;
  a11y: string[];
  i18nKeys: string[];
  usage: { title: string; code: string }[];
  props?: { name: string; type: string; default?: string; description?: string }[];
  clientBoundary?: string;
  underlyingLibrary?: string;
  tailwindExtend?: Record<string, unknown>;
}
