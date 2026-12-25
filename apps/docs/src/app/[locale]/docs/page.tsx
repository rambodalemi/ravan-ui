import { useTranslations } from "next-intl";
import { DocsHeading, DocsLead, DocsSection } from "@/components/docs-content";

export default function DocsIntroductionPage() {
  const t = useTranslations("docs.introduction");

  return (
    <article>
      <DocsHeading>{t("title")}</DocsHeading>
      <DocsLead>{t("lead")}</DocsLead>

      <DocsSection title={t("whatTitle")}>
        <p>{t("whatBody")}</p>
      </DocsSection>

      <DocsSection title={t("pillarsTitle")}>
        <ul className="list-disc space-y-1 ps-5">
          <li>{t("pillarRtl")}</li>
          <li>{t("pillarAi")}</li>
          <li>{t("pillarIdentity")}</li>
          <li>{t("pillarUpgrade")}</li>
        </ul>
      </DocsSection>
    </article>
  );
}
