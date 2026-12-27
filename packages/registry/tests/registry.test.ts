import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import registry from "../registry.json";

const root = path.join(import.meta.dirname, "..");
const packageName = (specifier: string) =>
  specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");

describe.each(registry.components)("$name", (entry) => {
  const folder = entry.type === "lib" ? "lib" : `components/${entry.name}`;
  const imported = entry.files.flatMap((file) =>
    [...readFileSync(path.join(root, folder, file), "utf8").matchAll(/from "([^"]+)"/g)].map((match) => match[1]!),
  );
  const packages = [
    ...new Set(imported.filter((specifier) => !/^(\.|@\/|react$)/.test(specifier)).map(packageName)),
  ];

  it("lists every imported package", () => {
    const listed = entry.dependencies.map((dependency) => dependency.replace(/(?<=.)@.*$/, ""));
    const baseline = ["clsx", "tailwind-merge"];
    expect(packages.filter((name) => !baseline.includes(name)).sort()).toEqual(listed.sort());
  });

  it("takes Radix from radix-ui only, so every primitive shares one direction context", () => {
    expect([...packages, ...entry.dependencies].filter((name) => name.startsWith("@radix-ui/"))).toEqual([]);
  });

  it("lists persian when it imports it", () => {
    expect(entry.registryDependencies.includes("persian")).toBe(imported.includes("@/lib/persian"));
  });
});
