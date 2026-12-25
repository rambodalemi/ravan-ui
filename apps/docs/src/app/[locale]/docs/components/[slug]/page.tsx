import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import registryIndex from "@ravan-ui/registry/registry.json";
import type { ComponentMeta } from "./meta-type";
import { CodeBlock, DocsSection } from "@/components/docs-content";
import {
  ButtonDemo,
  CardDemo,
  DialogDemo,
  InputDemo,
  SelectDemo,
  SidebarDemo,
  TabsDemo,
  ToastDemo,
  TooltipDemo,
} from "@/components/demos";

const DEMOS: Record<string, () => React.ReactElement> = {
  button: ButtonDemo,
  input: InputDemo,
  select: SelectDemo,
  dialog: DialogDemo,
  tooltip: TooltipDemo,
  card: CardDemo,
  tabs: TabsDemo,
  toast: ToastDemo,
  sidebar: SidebarDemo,
};

const COMPONENT_DIR = path.join(process.cwd(), "..", "..", "packages", "registry", "components");

function readMeta(slug: string): ComponentMeta | null {
  const component = registryIndex.components.find((c) => c.name === slug);
  if (!component) return null;
  const metaPath = path.join(COMPONENT_DIR, slug, component.meta);
  return JSON.parse(fs.readFileSync(metaPath, "utf8")) as ComponentMeta;
}

function readSourceFiles(slug: string): { name: string; content: string }[] {
  const component = registryIndex.components.find((c) => c.name === slug);
  if (!component) return [];
  return component.files.map((file) => ({
    name: file,
    content: fs.readFileSync(path.join(COMPONENT_DIR, slug, file), "utf8"),
  }));
}

export default async function ComponentPlaygroundPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = readMeta(slug);
  if (!meta) notFound();

  const component = registryIndex.components.find((c) => c.name === slug)!;
  const sourceFiles = readSourceFiles(slug);
  const Demo = DEMOS[slug];

  return (
    <PlaygroundBody slug={slug} meta={meta} dependencies={component.dependencies} sourceFiles={sourceFiles} Demo={Demo} />
  );
}

function PlaygroundBody({
  slug,
  meta,
  dependencies,
  sourceFiles,
  Demo,
}: {
  slug: string;
  meta: ComponentMeta;
  dependencies: string[];
  sourceFiles: { name: string; content: string }[];
  Demo?: () => React.ReactElement;
}) {
  const t = useTranslations("components");

  return (
    <article>
      <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{t("title")}</p>
      <h1 className="mt-1 font-display text-3xl font-semibold capitalize text-foreground">{slug}</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">{meta.description}</p>

      {meta.underlyingLibrary && (
        <p className="mt-3 inline-block rounded-md border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-sm text-destructive">
          {t("underlyingLibrary")}: {meta.underlyingLibrary}
        </p>
      )}

      <section className="mt-10 rounded-lg border border-dashed border-border bg-card p-8">
        {Demo ? <Demo /> : null}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-foreground">{t("install")}</h2>

        <div className="mt-4">
          <p className="text-sm font-medium text-foreground">{t("installCliTitle")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("installCliBody")}</p>
          <CodeBlock className="mt-2" code={`pnpm dlx @ravan-ui/cli add ${slug}`} />
        </div>

        <div className="mt-6">
          <p className="text-sm font-medium text-foreground">{t("installManualTitle")}</p>

          {dependencies.length > 0 && (
            <>
              <p className="mt-1 text-sm text-muted-foreground">{t("installManualDepsBody")}</p>
              <CodeBlock className="mt-2" code={`pnpm add ${dependencies.join(" ")}`} />
            </>
          )}

          <p className="mt-4 text-sm text-muted-foreground">{t("installManualCopyBody")}</p>
          <div className="mt-2 space-y-4">
            {sourceFiles.map((file) => (
              <div key={file.name}>
                <p className="mb-1 font-mono text-xs text-muted-foreground">
                  src/components/ui/{file.name}
                </p>
                <CodeBlock code={file.content} className="max-h-96 overflow-y-auto" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {meta.usage.length > 0 && (
        <DocsSection title={t("usage")}>
          {meta.usage.map((example) => (
            <div key={example.title}>
              <p className="mb-1 text-sm font-medium text-muted-foreground">{example.title}</p>
              <CodeBlock code={example.code} />
            </div>
          ))}
        </DocsSection>
      )}

      {meta.a11y.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-semibold text-foreground">{t("a11y")}</h2>
          <ul className="mt-3 list-disc space-y-1 ps-5 text-sm text-muted-foreground">
            {meta.a11y.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      {meta.clientBoundary && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-semibold text-foreground">{t("clientBoundary")}</h2>
          <p className="mt-3 text-sm text-muted-foreground">{meta.clientBoundary}</p>
        </section>
      )}

      {meta.i18nKeys.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-semibold text-foreground">{t("i18n")}</h2>
          <ul className="mt-3 list-disc space-y-1 ps-5 font-mono text-sm text-muted-foreground">
            {meta.i18nKeys.map((key) => (
              <li key={key}>{key}</li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
