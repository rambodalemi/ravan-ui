import { Command } from "commander";
import pkg from "../package.json" with { type: "json" };
import { initCommand } from "./commands/init.js";
import { addCommand } from "./commands/add.js";
import { listCommand } from "./commands/list.js";
import { diffCommand } from "./commands/diff.js";

const program = new Command();

program.name("ravan-ui").description("Copy Ravan UI component source into your project.").version(pkg.version);

program
  .command("init")
  .description("Set up ravan-ui.json, tailwind.config, postcss.config, global CSS, and the cn() utility.")
  .option("-y, --yes", "skip prompts and accept defaults", false)
  .action((opts) => initCommand({ cwd: process.cwd(), yes: opts.yes }));

program
  .command("add")
  .argument("<components...>", "component names to add")
  .description("Copy one or more components (and their dependencies) into your project.")
  .option("-r, --registry <url>", "override the registry URL from ravan-ui.json")
  .option("-y, --yes", "overwrite existing files without prompting", false)
  .action((components, opts) => addCommand(components, { cwd: process.cwd(), registry: opts.registry, yes: opts.yes }));

program
  .command("list")
  .description("List every component available in the registry.")
  .option("-r, --registry <url>", "registry URL (defaults to ravan-ui.json)")
  .action((opts) => listCommand({ cwd: process.cwd(), registry: opts.registry }));

program
  .command("diff")
  .argument("[components...]", "component names to check (defaults to all installed)")
  .description("Show how your local copy of a component differs from the upstream registry.")
  .option("-r, --registry <url>", "override the registry URL from ravan-ui.json")
  .option(
    "-p, --patch [dir]",
    "also write a git-apply-able patch (local -> upstream) per changed file, for selective merging",
  )
  .action((components, opts) =>
    diffCommand(components, { cwd: process.cwd(), registry: opts.registry, patch: opts.patch }),
  );

program.parseAsync().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
