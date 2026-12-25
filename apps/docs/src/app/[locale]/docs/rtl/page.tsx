import { useTranslations } from "next-intl";
import { CodeBlock, DocsHeading, DocsLead, DocsSection } from "@/components/docs-content";

export default function RtlGuidePage() {
  const t = useTranslations("docs.rtl");

  return (
    <article>
      <DocsHeading>{t("title")}</DocsHeading>
      <DocsLead>{t("lead")}</DocsLead>

      <DocsSection title={t("logicalTitle")}>
        <p>{t("logicalBody")}</p>
        <CodeBlock
          code={'<div className="ms-4 me-2 ps-3 pe-1 text-start">\n  {/* mirrors automatically under dir="rtl" */}\n</div>'}
        />
      </DocsSection>

      <DocsSection title={t("fontTitle")}>
        <p>{t("fontBody")}</p>
        <CodeBlock
          code={
            ':where([dir="rtl"], [lang="fa"]) {\n  --font-sans: var(--font-fa);\n  --font-display: var(--font-fa);\n  --font-mono: var(--font-fa);\n}'
          }
        />
      </DocsSection>

      <DocsSection title={t("transformsTitle")}>
        <p>{t("transformsBody")}</p>
        <CodeBlock code={'"fixed start-1/2 -translate-x-1/2 rtl:translate-x-1/2"'} />
      </DocsSection>

      <DocsSection title={t("nextIntlTitle")}>
        <p>{t("nextIntlBody")}</p>
        <CodeBlock
          code={
            'const dir = locale === "fa" ? "rtl" : "ltr";\n\nreturn <html lang={locale} dir={dir}>...</html>;'
          }
        />
      </DocsSection>
    </article>
  );
}
