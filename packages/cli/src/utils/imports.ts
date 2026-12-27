import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { RavanConfig, RegistryComponent } from "../types.js";
import { getTargetDir } from "./registry.js";

interface ImportAlias {
  prefix: string;
  dir: string;
}

/** Removes comments and trailing commas, leaving strings such as "@/*" untouched. */
function parseJsonc(text: string): unknown {
  const withoutComments = text.replace(/("(?:\\.|[^"\\])*")|\/\/.*|\/\*[\s\S]*?\*\//g, "$1");
  return JSON.parse(withoutComments.replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, "$1"));
}

async function readAliases(cwd: string): Promise<ImportAlias[]> {
  const file = ["tsconfig.json", "jsconfig.json"].map((name) => path.join(cwd, name)).find(existsSync);
  if (!file) return [];
  const { compilerOptions = {} } = parseJsonc(await readFile(file, "utf8")) as {
    compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> };
  };
  const base = path.resolve(cwd, compilerOptions.baseUrl ?? ".");
  return Object.entries(compilerOptions.paths ?? {}).flatMap(([pattern, targets]) =>
    pattern.endsWith("/*")
      ? targets
          .filter((target) => target.endsWith("/*"))
          .map((target) => ({ prefix: pattern.slice(0, -1), dir: path.resolve(base, target.slice(0, -2)) }))
      : [],
  );
}

function toImportPath(target: string, fromDir: string, aliases: ImportAlias[]): string {
  const inside = (dir: string) => target.startsWith(dir.endsWith(path.sep) ? dir : `${dir}${path.sep}`);
  const alias = aliases.find(({ dir }) => inside(dir));
  const posix = (value: string) => value.split(path.sep).join("/");
  if (alias) return `${alias.prefix}${posix(path.relative(alias.dir, target))}`;
  const relative = posix(path.relative(fromDir, target));
  return relative.startsWith(".") ? relative : `./${relative}`;
}

/** Points "@/lib/utils" and "@/lib/persian" at the configured files, through a tsconfig alias or a relative path. */
export async function createImportRewriter(cwd: string, config: RavanConfig) {
  const aliases = await readAliases(cwd);
  const utils = path.resolve(cwd, config.aliases.utils);
  const targets: Record<string, string> = { utils, persian: path.join(path.dirname(utils), "persian") };
  return (content: string, component: RegistryComponent): string => {
    const fromDir = path.resolve(cwd, getTargetDir(config, component));
    return content.replace(
      /(\bfrom\s+")@\/lib\/(utils|persian)(?=")/g,
      (_match, start: string, name: string) => `${start}${toImportPath(targets[name]!, fromDir, aliases)}`,
    );
  };
}
