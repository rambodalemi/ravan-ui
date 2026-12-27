import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ComponentMeta, RavanConfig, RegistryComponent, RegistryIndex } from "../types.js";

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

/** Resolves a registry file relative to registry.json: components/<name>/<file>, or lib/<file> for lib entries. */
function resolveAsset(registryUrl: string, component: RegistryComponent, file: string): string {
  const segments = component.type === "lib" ? ["lib", file] : ["components", component.name, file];
  if (isUrl(registryUrl)) return new URL(segments.join("/"), registryUrl).toString();
  return path.join(path.dirname(registryUrl), ...segments);
}

/** Lib files sit next to the configured utils file; everything else goes in the ui folder. */
export function getTargetDir(config: RavanConfig, component: RegistryComponent): string {
  return component.type === "lib" ? path.dirname(config.aliases.utils) : config.aliases.ui;
}

export async function getRegistryIndex(registryUrl: string): Promise<RegistryIndex> {
  const raw = await readText(registryUrl);
  return JSON.parse(raw) as RegistryIndex;
}

export async function getComponentMeta(
  registryUrl: string,
  component: RegistryComponent,
): Promise<ComponentMeta | null> {
  if (!component.meta) return null;
  const raw = await readText(resolveAsset(registryUrl, component, component.meta));
  return JSON.parse(raw) as ComponentMeta;
}

export async function getComponentFileContent(
  registryUrl: string,
  component: RegistryComponent,
  file: string,
): Promise<string> {
  return readText(resolveAsset(registryUrl, component, file));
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
