import { useTranslations } from "next-intl";
import { CodeBlock, DocsHeading, DocsLead, DocsSection } from "@/components/docs-content";

export default function CliGuidePage() {
  const t = useTranslations("docs.cli");

  return (
    <article>
      <DocsHeading>{t("title")}</DocsHeading>
      <DocsLead>{t("lead")}</DocsLead>

      <DocsSection title="init">
        <p>{t("initBody")}</p>
        <CodeBlock code={"ravan-ui init [-y]"} />
      </DocsSection>

      <DocsSection title="add">
        <p>{t("addBody")}</p>
        <CodeBlock code={"ravan-ui add <component...> [-r <registry-url>] [-y]"} />
      </DocsSection>

      <DocsSection title="list">
        <p>{t("listBody")}</p>
        <CodeBlock code={"ravan-ui list [-r <registry-url>]"} />
      </DocsSection>

      <DocsSection title="diff">
        <p>{t("diffBody")}</p>
        <CodeBlock code={"ravan-ui diff [component...]"} />
        <p>{t("diffPatchBody")}</p>
        <CodeBlock code={"ravan-ui diff button --patch"} />
        <p>{t("diffApplyBody")}</p>
        <CodeBlock
          code={
            "git apply .ravan-ui-patches/button-button.tsx.patch\n" +
            "# or, to keep whatever doesn't conflict with your own edits:\n" +
            "git apply --reject .ravan-ui-patches/button-button.tsx.patch"
          }
        />
      </DocsSection>
    </article>
  );
}
