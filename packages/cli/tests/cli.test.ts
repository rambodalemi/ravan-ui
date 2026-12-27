import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addCommand } from "../src/commands/add.js";
import { diffCommand } from "../src/commands/diff.js";
import { initCommand } from "../src/commands/init.js";
import { runInstall } from "../src/utils/package-manager.js";

vi.mock("../src/utils/package-manager.js", () => ({ runInstall: vi.fn() }));

const registry = path.join(import.meta.dirname, "../../registry/registry.json");
let cwd: string;
let output: string[];

const read = (file: string) => readFile(path.join(cwd, file), "utf8");
const write = async (file: string, content: string) => {
  await mkdir(path.dirname(path.join(cwd, file)), { recursive: true });
  await writeFile(path.join(cwd, file), content);
};

async function configure(aliases: { ui: string; utils: string }) {
  await initCommand({ cwd, yes: true });
  const config = JSON.parse(await read("ravan-ui.json"));
  await write("ravan-ui.json", JSON.stringify({ ...config, aliases: { ...config.aliases, ...aliases } }));
}

beforeEach(async () => {
  cwd = await mkdtemp(path.join(os.tmpdir(), "ravan-ui-"));
  output = [];
  vi.spyOn(console, "log").mockImplementation((line = "") => void output.push(String(line)));
  vi.mocked(runInstall).mockClear();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(cwd, { recursive: true, force: true });
});

describe("init", () => {
  it("reads the registry from GitHub and imports the tokens by file path", async () => {
    await initCommand({ cwd, yes: true });
    expect(JSON.parse(await read("ravan-ui.json")).registryUrl).toBe(
      "https://raw.githubusercontent.com/rambodalemi/ravan-ui/main/packages/registry/registry.json",
    );
    expect(await read("src/styles/globals.css")).toContain('@import "@ravan-ui/tokens/src/tokens.css";');
  });

  it("sets up PostCSS and installs what it needs", async () => {
    await initCommand({ cwd, yes: true });
    const { default: config } = await import(path.join(cwd, "postcss.config.mjs"));
    expect(config).toEqual({ plugins: { tailwindcss: {}, autoprefixer: {} } });
    expect(vi.mocked(runInstall).mock.calls[0]![1]).toEqual(
      expect.arrayContaining(["postcss", "autoprefixer", "tailwindcss@3", "tailwind-merge@2"]),
    );
  });

  it.each(["postcss.config.js", "postcss.config.ts", ".postcssrc.json"])("leaves an existing %s alone", async (file) => {
    await write(file, "existing");
    await initCommand({ cwd, yes: true });
    expect(await read(file)).toBe("existing");
    expect(existsSync(path.join(cwd, "postcss.config.mjs"))).toBe(false);
    expect(output.join("\n")).toContain(`${file} already exists`);
  });

  it("does not import the tokens twice", async () => {
    await write("src/styles/globals.css", '@import "@ravan-ui/tokens/css";\n');
    await initCommand({ cwd, yes: true });
    expect((await read("src/styles/globals.css")).match(/@ravan-ui\/tokens/g)).toHaveLength(1);
  });
});

describe("add and diff", () => {
  const cases = [
    {
      name: "default paths",
      tsconfig: '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
      ui: "src/components/ui",
      utils: "src/lib/utils",
      expected: "@/lib",
      utilsName: "utils",
    },
    {
      name: "a moved and renamed utils file",
      tsconfig: '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
      ui: "src/components/ui",
      utils: "src/shared/cn",
      expected: "@/shared",
      utilsName: "cn",
    },
    {
      name: "another alias in a tsconfig with comments and trailing commas",
      tsconfig: '{\n  // "paths" below\n  "compilerOptions": { /* x */ "baseUrl": ".", "paths": { "~/*": ["./app/*"], }, },\n}',
      ui: "app/ui",
      utils: "app/lib/utils",
      expected: "~/lib",
      utilsName: "utils",
    },
    {
      name: "no src folder",
      tsconfig: '{ "compilerOptions": { "paths": { "@/*": ["./*"] } } }',
      ui: "components/ui",
      utils: "lib/utils",
      expected: "@/lib",
      utilsName: "utils",
    },
    {
      name: "no alias",
      tsconfig: "{}",
      ui: "src/components/ui",
      utils: "src/helpers/utils",
      expected: "../../helpers",
      utilsName: "utils",
    },
  ];

  it.each(cases)("points imports at $name and shows no false changes", async ({ tsconfig, ui, utils, expected, utilsName }) => {
    await write("tsconfig.json", tsconfig);
    await configure({ ui, utils });
    await addCommand(["toman-input"], { cwd, registry, yes: true });

    const source = await read(`${ui}/toman-input.tsx`);
    expect(source).toContain(`from "${expected}/persian"`);
    expect(source).toContain(`from "${expected}/${utilsName}"`);
    expect(existsSync(path.join(cwd, path.dirname(utils), "persian.ts"))).toBe(true);

    output = [];
    await diffCommand([], { cwd, registry });
    expect(output.join("\n")).toContain("No local modifications");
  });

  it("still shows a real change, and its patch keeps the configured imports", async () => {
    await write("tsconfig.json", cases[1]!.tsconfig);
    await configure({ ui: "src/components/ui", utils: "src/shared/cn" });
    await addCommand(["card"], { cwd, registry, yes: true });
    const source = await read("src/components/ui/card.tsx");
    await write("src/components/ui/card.tsx", source.replace("Card.displayName", "// mine\nCard.displayName"));
    await diffCommand(["card"], { cwd, registry, patch: "patches" });
    const patch = await read("patches/card-card.tsx.patch");
    expect(patch).toContain("-// mine");
    expect(patch).not.toContain("@/lib/utils");
  });
});
