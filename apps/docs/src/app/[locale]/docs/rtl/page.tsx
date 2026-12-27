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
            ':root[dir="rtl"],\n:root[lang="fa"] {\n  --font-sans: var(--font-fa);\n  --font-display: var(--font-fa);\n  --leading-base: 1.75rem;\n}'
          }
        />
      </DocsSection>

      <DocsSection title={t("transformsTitle")}>
        <p>{t("transformsBody")}</p>
        <CodeBlock code={'"fixed inset-0 m-auto h-fit w-[calc(100%-2rem)] max-w-lg"'} />
      </DocsSection>

      <DocsSection title={t("directionTitle")}>
        <p>{t("directionBody")}</p>
        <CodeBlock
          code={
            '<html lang="fa" dir="rtl">\n  <body>\n    <DirectionProvider>{children}</DirectionProvider>\n  </body>\n</html>'
          }
        />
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
