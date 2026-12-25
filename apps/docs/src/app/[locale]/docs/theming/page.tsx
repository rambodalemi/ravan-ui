import { useTranslations } from "next-intl";
import { CodeBlock, DocsHeading, DocsLead, DocsSection } from "@/components/docs-content";

export default function ThemingGuidePage() {
  const t = useTranslations("docs.theming");

  return (
    <article>
      <DocsHeading>{t("title")}</DocsHeading>
      <DocsLead>{t("lead")}</DocsLead>

      <DocsSection title={t("tokensTitle")}>
        <p>{t("tokensBody")}</p>
        <CodeBlock code={'--primary: 196 100% 47%;\n--background: 198 62% 97%;\n--radius: 0.25rem;'} />
      </DocsSection>

      <DocsSection title={t("darkModeTitle")}>
        <p>{t("darkModeBody")}</p>
        <CodeBlock code={'<html className={isDark ? "dark" : ""}>...</html>'} />
      </DocsSection>

      <DocsSection title={t("motionTitle")}>
        <p>{t("motionBody")}</p>
        <CodeBlock code={"transition-colors duration-fast ease-signature"} />
      </DocsSection>

      <DocsSection title={t("overrideTitle")}>
        <p>{t("overrideBody")}</p>
        <CodeBlock code={':root {\n  --primary: 340 82% 52%;\n}'} />
      </DocsSection>
    </article>
  );
}
