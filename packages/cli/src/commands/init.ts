import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import prompts from "prompts";
import pc from "picocolors";
import { configExists, writeConfig, writeTailwindExtend } from "../utils/config.js";
import { runInstall } from "../utils/package-manager.js";
import type { RavanConfig } from "../types.js";

const DEFAULT_REGISTRY_URL = "https://raw.githubusercontent.com/rambodalemi/ravan-ui/main/packages/registry/registry.json";

const POSTCSS_CONFIG = `const config = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};

export default config;
`;

const TAILWIND_CONFIG_TEMPLATE = (cssPath: string) => `import type { Config } from "tailwindcss";
import ravanPreset from "@ravan-ui/tokens/preset";

export default {
  presets: [ravanPreset],
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      ...require("./ravan-ui.tailwind.json").theme.extend,
    },
  },
} satisfies Config;

// Global stylesheet expected at: ${cssPath}
`;

export async function initCommand(options: { cwd: string; yes: boolean }) {
  const { cwd } = options;

  if (await configExists(cwd)) {
    console.log(pc.yellow("ravan-ui.json already exists — nothing to do. Run `ravan-ui add <component>` next."));
    return;
  }

  const answers = options.yes
    ? {
        componentsDir: "src/components",
        uiDir: "src/components/ui",
        utilsPath: "src/lib/utils",
        cssPath: "src/styles/globals.css",
        rsc: true,
        registryUrl: DEFAULT_REGISTRY_URL,
      }
    : await prompts([
        { type: "text", name: "componentsDir", message: "Components directory", initial: "src/components" },
        { type: "text", name: "uiDir", message: "Primitives (ui) directory", initial: "src/components/ui" },
        { type: "text", name: "utilsPath", message: "Path for the cn() utility", initial: "src/lib/utils" },
        { type: "text", name: "cssPath", message: "Global CSS file", initial: "src/styles/globals.css" },
        { type: "confirm", name: "rsc", message: "Using React Server Components?", initial: true },
        { type: "text", name: "registryUrl", message: "Registry URL", initial: DEFAULT_REGISTRY_URL },
      ]);

  const config: RavanConfig = {
    $schema: "https://ravan-ui.dev/schema.json",
    style: "default",
    rsc: answers.rsc,
    tsx: true,
    tailwind: {
      config: "tailwind.config.ts",
      css: answers.cssPath,
      baseColor: "navy-teal",
    },
    aliases: {
      components: answers.componentsDir,
      utils: answers.utilsPath,
      ui: answers.uiDir,
    },
    registryUrl: answers.registryUrl,
  };

  await writeConfig(cwd, config);
  await writeTailwindExtend(cwd, { theme: { extend: { keyframes: {}, animation: {} } } });

  await mkdir(path.join(cwd, config.aliases.ui), { recursive: true });
  await mkdir(path.dirname(path.join(cwd, config.aliases.utils)), { recursive: true });
  await mkdir(path.dirname(path.join(cwd, config.tailwind.css)), { recursive: true });

  const tailwindConfigPath = path.join(cwd, config.tailwind.config);
  if (!existsSync(tailwindConfigPath)) {
    await writeFile(tailwindConfigPath, TAILWIND_CONFIG_TEMPLATE(config.tailwind.css), "utf8");
    console.log(pc.green(`Created ${config.tailwind.config}`));
  } else {
    console.log(
      pc.yellow(
        `${config.tailwind.config} already exists. Add manually:\n` +
          `  import ravanPreset from "@ravan-ui/tokens/preset";\n` +
          `  presets: [ravanPreset],\n` +
          `  theme: { extend: { ...require("./ravan-ui.tailwind.json").theme.extend } }`,
      ),
    );
  }

  const postcssConfig = (await readdir(cwd)).find((file) => /^(postcss\.config\.\w+|\.postcssrc(\.\w+)?)$/.test(file));
  if (postcssConfig) {
    console.log(
      pc.yellow(`${postcssConfig} already exists. Make sure its plugins are tailwindcss and autoprefixer.`),
    );
  } else {
    await writeFile(path.join(cwd, "postcss.config.mjs"), POSTCSS_CONFIG, "utf8");
    console.log(pc.green("Created postcss.config.mjs"));
  }

  const cssFullPath = path.join(cwd, config.tailwind.css);
  const cssImportLine = `@import "@ravan-ui/tokens/src/tokens.css";\n@tailwind base;\n@tailwind components;\n@tailwind utilities;\n`;
  if (!existsSync(cssFullPath)) {
    await writeFile(cssFullPath, cssImportLine, "utf8");
    console.log(pc.green(`Created ${config.tailwind.css}`));
  } else {
    const existing = await readFile(cssFullPath, "utf8");
    if (!existing.includes("@ravan-ui/tokens/")) {
      await writeFile(cssFullPath, `@import "@ravan-ui/tokens/src/tokens.css";\n${existing}`, "utf8");
      console.log(pc.green(`Added token import to ${config.tailwind.css}`));
    }
  }

  const utilsFullPath = `${path.join(cwd, config.aliases.utils)}.ts`;
  if (!existsSync(utilsFullPath)) {
    await writeFile(
      utilsFullPath,
      `import { clsx, type ClassValue } from "clsx";\nimport { twMerge } from "tailwind-merge";\n\nexport function cn(...inputs: ClassValue[]) {\n  return twMerge(clsx(inputs));\n}\n`,
      "utf8",
    );
    console.log(pc.green(`Created ${config.aliases.utils}.ts`));
  }

  const dependencies = ["@ravan-ui/tokens", "tailwindcss@3", "postcss", "autoprefixer", "clsx", "tailwind-merge@2"];
  console.log(pc.bold(`\nInstalling base dependencies (${dependencies.join(", ")})...`));
  await runInstall(cwd, dependencies);

  console.log(pc.bold(pc.green("\nravan-ui initialized.")) + " Run " + pc.cyan("ravan-ui add <component>") + " next.");
}
