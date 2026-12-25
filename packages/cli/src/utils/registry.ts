import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ComponentMeta, RegistryIndex } from "../types.js";

function isUrl(value: string): boolean {
  return /^https?:\/\//.test(value);
}

async function readText(location: string): Promise<string> {
  if (isUrl(location)) {
    const res = await fetch(location);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${location}: ${res.status} ${res.statusText}`);
    }
    return res.text();
  }
  return readFile(location, "utf8");
}

/** Resolves a component/meta file path relative to registry.json's location. */
function resolveAsset(registryUrl: string, componentName: string, file: string): string {
  if (isUrl(registryUrl)) {
    return new URL(`components/${componentName}/${file}`, registryUrl).toString();
  }
  const base = path.dirname(registryUrl);
  return path.join(base, "components", componentName, file);
}

export async function getRegistryIndex(registryUrl: string): Promise<RegistryIndex> {
  const raw = await readText(registryUrl);
  return JSON.parse(raw) as RegistryIndex;
}

export async function getComponentMeta(
  registryUrl: string,
  componentName: string,
  metaFile: string,
): Promise<ComponentMeta> {
  const raw = await readText(resolveAsset(registryUrl, componentName, metaFile));
  return JSON.parse(raw) as ComponentMeta;
}

export async function getComponentFileContent(
  registryUrl: string,
  componentName: string,
  file: string,
): Promise<string> {
  return readText(resolveAsset(registryUrl, componentName, file));
}

/** Resolves a component and every registryDependency it transitively needs, in dependency-first order. */
export async function resolveComponentTree(
  registryUrl: string,
  index: RegistryIndex,
  names: string[],
) {
  const byName = new Map(index.components.map((c) => [c.name, c]));
  const visited = new Set<string>();
  const ordered: string[] = [];

  function visit(name: string) {
    if (visited.has(name)) return;
    const component = byName.get(name);
    if (!component) {
      throw new Error(`Component "${name}" not found in registry.`);
    }
    visited.add(name);
    for (const dep of component.registryDependencies) visit(dep);
    ordered.push(name);
  }

  for (const name of names) visit(name);
  return ordered.map((name) => byName.get(name)!);
}
