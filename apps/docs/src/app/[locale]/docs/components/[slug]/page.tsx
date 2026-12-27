import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import registryIndex from "@ravan-ui/registry/registry.json";
import type { ComponentMeta } from "./meta-type";
import { CodeBlock, DocsSection } from "@/components/docs-content";
import {
  ButtonDemo,
  CardDemo,
  DataTableDemo,
  DialogDemo,
  DirectionDemo,
  InputDemo,
  IranianPhoneInputDemo,
  JalaliDatePickerDemo,
  OtpInputDemo,
  PersianNumberInputDemo,
  SelectDemo,
  SidebarDemo,
  TabsDemo,
  ToastDemo,
  TomanInputDemo,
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
  direction: DirectionDemo,
  "jalali-date-picker": JalaliDatePickerDemo,
  "toman-input": TomanInputDemo,
  "persian-number-input": PersianNumberInputDemo,
  "otp-input": OtpInputDemo,
  "iranian-phone-input": IranianPhoneInputDemo,
  "data-table": DataTableDemo,
};

const REGISTRY_DIR = path.join(process.cwd(), "..", "..", "packages", "registry");

type RegistryEntry = (typeof registryIndex.components)[number];

function findEntry(slug: string): RegistryEntry | undefined {
  return registryIndex.components.find((entry) => entry.name === slug);
}

function readMeta(slug: string): ComponentMeta | null {
  const entry = findEntry(slug);
  if (!entry?.meta) return null;
  return JSON.parse(fs.readFileSync(path.join(REGISTRY_DIR, "components", slug, entry.meta), "utf8")) as ComponentMeta;
}

function readSourceFiles(entry: RegistryEntry): { name: string; content: string }[] {
  const isLib = entry.type === "lib";
  const dir = isLib ? path.join(REGISTRY_DIR, "lib") : path.join(REGISTRY_DIR, "components", entry.name);
  const shared = entry.registryDependencies.flatMap((name) => {
    const dependency = findEntry(name);
    return dependency ? readSourceFiles(dependency) : [];
  });
  return [
    ...shared,
    ...entry.files.map((file) => ({
      name: `${isLib ? "src/lib" : "src/components/ui"}/${file}`,
      content: fs.readFileSync(path.join(dir, file), "utf8"),
    })),
  ];
}

export const dynamicParams = false;

export function generateStaticParams() {
  return registryIndex.components.filter(({ type }) => type === "ui").map(({ name }) => ({ slug: name }));
}

export default async function ComponentPlaygroundPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = findEntry(slug);
  const meta = readMeta(slug);
  if (!entry || !meta) notFound();

  return (
    <PlaygroundBody
      slug={slug}
      meta={meta}
      dependencies={entry.dependencies}
      sourceFiles={readSourceFiles(entry)}
      Demo={DEMOS[slug]}
    />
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
  const locale = useLocale();

  return (
    <article>
      <p className="text-sm text-muted-foreground">{t("title")}</p>
      <h1 className="mt-1 font-display text-3xl font-semibold text-foreground">{t(`names.${slug}`)}</h1>
      <p dir="ltr" className="mt-1 w-fit font-mono text-sm text-muted-foreground">
        {slug}
      </p>
      <p className="mt-3 max-w-2xl break-words text-muted-foreground">{locale === "fa" ? meta.descriptionFa : meta.description}</p>

      {meta.underlyingLibrary && (
        <p className="mt-3 text-sm text-foreground">
          {t("underlyingLibrary")}: <bdi dir="ltr">{meta.underlyingLibrary}</bdi>
        </p>
      )}

      <section className="mt-10 rounded-lg border border-border bg-card p-4 sm:p-8">
        {Demo ? <Demo /> : null}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-foreground">{t("install")}</h2>

        <div className="mt-4">
          <p className="text-sm font-medium text-foreground">{t("installCliTitle")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("installCliBody")}</p>
          <CodeBlock className="mt-2" code={`pnpm dlx ravan-ui add ${slug}`} />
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
                <p dir="ltr" className="mb-1 font-mono text-xs text-muted-foreground">
                  {file.name}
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

      {meta.props && meta.props.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-semibold text-foreground">{t("props")}</h2>
          <div dir="ltr" lang="en" tabIndex={0} className="mt-3 overflow-x-auto rounded-md border border-border">
            <table className="w-full text-start text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  {["Prop", "Type", "Default", "Description"].map((heading) => (
                    <th key={heading} scope="col" className="px-3 py-2 text-start font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border align-top">
                {meta.props.map((prop) => (
                  <tr key={prop.name}>
                    <th scope="row" className="px-3 py-2 text-start font-mono text-xs font-medium text-foreground">
                      {prop.name}
                    </th>
                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{prop.type}</td>
                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{prop.default}</td>
                    <td className="min-w-48 px-3 py-2 text-muted-foreground">{prop.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {meta.a11y.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-semibold text-foreground">{t("a11y")}</h2>
          <ul dir="ltr" lang="en" className="mt-3 list-disc space-y-1 ps-5 text-sm text-muted-foreground">
            {meta.a11y.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      {meta.clientBoundary && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-semibold text-foreground">{t("clientBoundary")}</h2>
          <p dir="ltr" lang="en" className="mt-3 text-sm text-muted-foreground">{meta.clientBoundary}</p>
        </section>
      )}

      {meta.i18nKeys.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-semibold text-foreground">{t("i18n")}</h2>
          <ul dir="ltr" lang="en" className="mt-3 list-disc space-y-1 ps-5 font-mono text-sm text-muted-foreground">
            {meta.i18nKeys.map((key) => (
              <li key={key}>{key}</li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
