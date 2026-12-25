import { existsSync } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

export type PackageManager = "pnpm" | "yarn" | "npm" | "bun";

export function detectPackageManager(cwd: string): PackageManager {
  if (existsSync(path.join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(path.join(cwd, "yarn.lock"))) return "yarn";
  if (existsSync(path.join(cwd, "bun.lockb"))) return "bun";
  return "npm";
}

export function installCommand(pm: PackageManager, deps: string[]): [string, string[]] {
  if (deps.length === 0) return [pm, ["install"]];
  switch (pm) {
    case "pnpm":
      return ["pnpm", ["add", ...deps]];
    case "yarn":
      return ["yarn", ["add", ...deps]];
    case "bun":
      return ["bun", ["add", ...deps]];
    default:
      return ["npm", ["install", ...deps]];
  }
}

function quoteArg(arg: string): string {
  return /[^\w.@/-]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg;
}

export function runInstall(cwd: string, deps: string[]): Promise<void> {
  const pm = detectPackageManager(cwd);
  const [cmd, args] = installCommand(pm, deps);
  const command = [cmd, ...args].map(quoteArg).join(" ");
  return new Promise((resolve, reject) => {
    const child = spawn(command, { cwd, stdio: "inherit", shell: true });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with code ${code}`))));
  });
}
