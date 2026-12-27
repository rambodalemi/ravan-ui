import pc from "picocolors";
import { readConfig } from "../utils/config.js";
import { getRegistryIndex } from "../utils/registry.js";

export async function listCommand(options: { cwd: string; registry?: string }) {
  const registryUrl = options.registry ?? (await readConfig(options.cwd).catch(() => undefined))?.registryUrl;
  if (!registryUrl) {
    console.error(pc.red("No registry URL. Pass --registry <url> or run `ravan-ui init` first."));
    process.exitCode = 1;
    return;
  }

  const index = await getRegistryIndex(registryUrl);
  const components = index.components.filter((entry) => entry.type !== "lib");
  const libs = index.components.filter((entry) => entry.type === "lib");
  const width = Math.max(...index.components.map((entry) => entry.name.length)) + 2;
  const print = (entry: (typeof index.components)[number]) =>
    console.log(`${pc.cyan(entry.name.padEnd(width))} ${pc.dim(entry.description)}`);

  console.log(pc.bold(`${index.name} registry: ${components.length} components\n`));
  components.forEach(print);
  if (libs.length > 0) {
    console.log(pc.bold("\nShared lib (added automatically when a component needs it)\n"));
    libs.forEach(print);
  }
}
