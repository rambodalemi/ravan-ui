declare module "tailwindcss-animate" {
  import type { PluginCreator } from "tailwindcss/types/config";
  const plugin: { handler: PluginCreator };
  export default plugin;
}
