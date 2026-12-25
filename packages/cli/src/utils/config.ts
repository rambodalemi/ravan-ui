import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RavanConfig } from "../types.js";

export const CONFIG_FILE = "ravan-ui.json";
export const TAILWIND_EXTEND_FILE = "ravan-ui.tailwind.json";

export async function configExists(cwd: string): Promise<boolean> {
  try {
    await readFile(path.join(cwd, CONFIG_FILE));
    return true;
  } catch {
    return false;
  }
}

export async function readConfig(cwd: string): Promise<RavanConfig> {
  const raw = await readFile(path.join(cwd, CONFIG_FILE), "utf8");
  return JSON.parse(raw) as RavanConfig;
}

export async function writeConfig(cwd: string, config: RavanConfig): Promise<void> {
  await writeFile(path.join(cwd, CONFIG_FILE), `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

export interface TailwindExtend {
  theme: { extend: { keyframes: Record<string, unknown>; animation: Record<string, string> } };
}

export async function readTailwindExtend(cwd: string): Promise<TailwindExtend> {
  try {
    const raw = await readFile(path.join(cwd, TAILWIND_EXTEND_FILE), "utf8");
    return JSON.parse(raw) as TailwindExtend;
  } catch {
    return { theme: { extend: { keyframes: {}, animation: {} } } };
  }
}

export async function writeTailwindExtend(cwd: string, extend: TailwindExtend): Promise<void> {
  await writeFile(
    path.join(cwd, TAILWIND_EXTEND_FILE),
    `${JSON.stringify(extend, null, 2)}\n`,
    "utf8",
  );
}

/** Merges a component's keyframes/animation fragment into the project's accumulator file. Pure JSON merge — never touches the user's tailwind.config.ts directly. */
export function mergeTailwindExtend(
  base: TailwindExtend,
  fragment?: { keyframes?: Record<string, unknown>; animation?: Record<string, string> },
): TailwindExtend {
  if (!fragment) return base;
  return {
    theme: {
      extend: {
        keyframes: { ...base.theme.extend.keyframes, ...fragment.keyframes },
        animation: { ...base.theme.extend.animation, ...fragment.animation },
      },
    },
  };
}
