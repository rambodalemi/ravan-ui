import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { diffLines, createTwoFilesPatch } from "diff";
import pc from "picocolors";
import { readConfig } from "../utils/config.js";
import { createImportRewriter } from "../utils/imports.js";
import { getComponentFileContent, getRegistryIndex, getTargetDir, resolveComponentTree } from "../utils/registry.js";

export async function diffCommand(
  names: string[],
  options: { cwd: string; registry?: string; patch?: string | boolean },
) {
  const { cwd } = options;
  const config = await readConfig(cwd);
  const registryUrl = options.registry ?? config.registryUrl;

  const index = await getRegistryIndex(registryUrl);
  const targets = names.length > 0 ? names : index.components.map((c) => c.name);
  const components = await resolveComponentTree(registryUrl, index, targets);

  const rewriteImports = await createImportRewriter(cwd, config);

  const patchDir = options.patch ? (typeof options.patch === "string" ? options.patch : ".ravan-ui-patches") : null;
  if (patchDir) await mkdir(path.join(cwd, patchDir), { recursive: true });

  let anyDiff = false;
  const writtenPatches: string[] = [];

  for (const component of components) {
    for (const file of component.files) {
      const localPath = path.join(cwd, getTargetDir(config, component), file);
      if (!existsSync(localPath)) continue;

      const [local, original] = await Promise.all([
        readFile(localPath, "utf8"),
        getComponentFileContent(registryUrl, component, file),
      ]);
      const upstream = rewriteImports(original, component);

      if (local === upstream) continue;

      anyDiff = true;
      console.log(pc.bold(`\n${path.relative(cwd, localPath)}`));
      for (const part of diffLines(upstream, local)) {
        const color = part.added ? pc.green : part.removed ? pc.red : pc.dim;
        const prefix = part.added ? "+" : part.removed ? "-" : " ";
        for (const line of part.value.split("\n")) {
          if (line === "" && part.value.endsWith("\n")) continue;
          console.log(color(`${prefix} ${line}`));
        }
      }

      if (patchDir) {
        // "old" side is the user's current file, "new" side is upstream — applying this
        // patch with `git apply` moves local toward upstream. Each hunk is matched by its
        // surrounding context; `git apply --reject` applies whatever hunks don't conflict
        // with the user's own edits and writes the rest to a .rej file — a real, selective
        // merge, not just a read-only view.
        const relativeTarget = path.join(getTargetDir(config, component), file).split(path.sep).join("/");
        const patchText = createTwoFilesPatch(
          `a/${relativeTarget}`,
          `b/${relativeTarget}`,
          local,
          upstream,
          "local (yours)",
          "upstream (registry)",
        );
        const patchPath = path.join(cwd, patchDir!, `${component.name}-${file}.patch`);
        await writeFile(patchPath, patchText, "utf8");
        writtenPatches.push(path.relative(cwd, patchPath));
      }
    }
  }

  if (!anyDiff) {
    console.log(pc.green("No local modifications found relative to the upstream registry."));
    return;
  }

  if (writtenPatches.length > 0) {
    console.log(pc.bold("\nPatches written:"));
    for (const p of writtenPatches) console.log(pc.dim(`  ${p}`));
    console.log(
      pc.dim(
        `\nReview each patch, then:\n` +
          `  git apply <patch-file>            applies cleanly, or fails with nothing changed if a hunk conflicts with your edits\n` +
          `  git apply --reject <patch-file>   applies every hunk that doesn't conflict, writes the rest to a .rej file to merge by hand`,
      ),
    );
  }
}
