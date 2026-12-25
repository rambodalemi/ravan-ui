export interface RegistryComponent {
  name: string;
  type: "ui";
  description: string;
  files: string[];
  registryDependencies: string[];
  dependencies: string[];
  meta: string;
}

export interface RegistryIndex {
  name: string;
  components: RegistryComponent[];
}

export interface ComponentMeta {
  name: string;
  description: string;
  a11y: string[];
  i18nKeys: string[];
  usage: { title: string; code: string }[];
  clientBoundary?: string;
  /**
   * Required for any component that is a thin wrapper over a heavier
   * external library (table, date picker, charts, ...) — names that library
   * and states what assembly the consumer still has to do themselves. See
   * CONTRIBUTING.md "Complex components".
   */
  underlyingLibrary?: string;
  tailwindExtend?: {
    keyframes?: Record<string, unknown>;
    animation?: Record<string, string>;
  };
}

export interface RavanConfig {
  $schema: string;
  style: "default";
  rsc: boolean;
  tsx: boolean;
  tailwind: {
    config: string;
    css: string;
    baseColor: string;
  };
  aliases: {
    components: string;
    utils: string;
    ui: string;
  };
  registryUrl: string;
}
