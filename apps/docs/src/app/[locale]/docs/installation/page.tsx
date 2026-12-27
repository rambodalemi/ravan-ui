import { useTranslations } from "next-intl";
import { CodeBlock, DocsHeading, DocsLead, DocsSection } from "@/components/docs-content";

export default function InstallationPage() {
  const t = useTranslations("docs.installation");

  return (
    <article>
      <DocsHeading>{t("title")}</DocsHeading>
      <DocsLead>{t("lead")}</DocsLead>

      <DocsSection title={t("requirementsTitle")}>
        <ul className="list-disc space-y-1 ps-5">
          <li>{t("requirementNode")}</li>
          <li>{t("requirementTailwind")}</li>
          <li>{t("requirementAlias")}</li>
        </ul>
      </DocsSection>

      <DocsSection title={t("initTitle")}>
        <p>{t("initBody")}</p>
        <CodeBlock code={"pnpm dlx ravan-ui init"} />
        <p>{t("initWhatBody")}</p>
        <ul className="list-disc space-y-1 ps-5">
          <li>{t("initWhatConfig")}</li>
          <li>{t("initWhatTailwind")}</li>
          <li>{t("initWhatPostcss")}</li>
          <li>{t("initWhatCss")}</li>
          <li>{t("initWhatUtils")}</li>
          <li>{t("initWhatDeps")}</li>
        </ul>
      </DocsSection>

      <DocsSection title={t("addTitle")}>
        <p>{t("addBody")}</p>
        <CodeBlock code={"pnpm dlx ravan-ui add button dialog toast"} />
        <p>{t("addWhatBody")}</p>
      </DocsSection>
    </article>
  );
}
