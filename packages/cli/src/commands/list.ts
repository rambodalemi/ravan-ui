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
  console.log(pc.bold(`${index.name} registry — ${index.components.length} components\n`));
  for (const component of index.components) {
    console.log(`${pc.cyan(component.name.padEnd(12))} ${pc.dim(component.description)}`);
  }
}
