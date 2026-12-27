import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import pc from "picocolors";
import { readConfig, readTailwindExtend, writeTailwindExtend, mergeTailwindExtend } from "../utils/config.js";
import {
  getComponentFileContent,
  getComponentMeta,
  getRegistryIndex,
  getTargetDir,
  resolveComponentTree,
} from "../utils/registry.js";
import { createImportRewriter } from "../utils/imports.js";
import { runInstall } from "../utils/package-manager.js";

export async function addCommand(names: string[], options: { cwd: string; registry?: string; yes: boolean }) {
  const { cwd } = options;
  const config = await readConfig(cwd);
  const registryUrl = options.registry ?? config.registryUrl;

  const index = await getRegistryIndex(registryUrl);
  const components = await resolveComponentTree(registryUrl, index, names);

  const rewriteImports = await createImportRewriter(cwd, config);
  const allDeps = new Set<string>();
  let tailwindExtend = await readTailwindExtend(cwd);

  for (const component of components) {
    const targetDir = path.join(cwd, getTargetDir(config, component));
    await mkdir(targetDir, { recursive: true });

    for (const file of component.files) {
      const content = rewriteImports(await getComponentFileContent(registryUrl, component, file), component);
      const targetPath = path.join(targetDir, file);
      if (existsSync(targetPath) && !options.yes) {
        console.log(pc.yellow(`Skipping ${file} — already exists (use --yes to overwrite).`));
        continue;
      }
      await writeFile(targetPath, content, "utf8");
      console.log(pc.green(`+ ${path.relative(cwd, targetPath)}`));
    }

    for (const dep of component.dependencies) allDeps.add(dep);

    const meta = await getComponentMeta(registryUrl, component);
    if (!meta) continue;
    tailwindExtend = mergeTailwindExtend(tailwindExtend, meta.tailwindExtend);

    if (meta.underlyingLibrary) {
      console.log(pc.yellow(`  wraps: ${meta.underlyingLibrary}`));
    }
    if (meta.clientBoundary) {
      console.log(pc.dim(`  client boundary: ${meta.clientBoundary}`));
    }
    if (meta.a11y.length > 0) {
      console.log(pc.dim(`  a11y: ${meta.a11y.join("; ")}`));
    }
    if (meta.i18nKeys.length > 0) {
      console.log(pc.dim(`  i18n keys used: ${meta.i18nKeys.join(", ")}`));
    }
  }

  await writeTailwindExtend(cwd, tailwindExtend);

  if (allDeps.size > 0) {
    console.log(pc.bold(`\nInstalling ${allDeps.size} dependenc${allDeps.size === 1 ? "y" : "ies"}...`));
    await runInstall(cwd, [...allDeps]);
  }

  console.log(pc.bold(pc.green(`\nAdded ${components.map((c) => c.name).join(", ")}.`)));
}
