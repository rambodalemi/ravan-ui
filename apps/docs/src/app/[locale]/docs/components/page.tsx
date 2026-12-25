import { useTranslations } from "next-intl";
import registryIndex from "@ravan-ui/registry/registry.json";
import { Link } from "@/i18n/navigation";

export default function ComponentsPage() {
  const t = useTranslations("components");

  return (
    <article>
      <h1 className="font-display text-3xl font-semibold text-foreground">{t("title")}</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">{t("subtitle")}</p>

      <ul className="mt-8 divide-y divide-border overflow-hidden rounded-md border border-border">
        {registryIndex.components.map((component) => (
          <li key={component.name}>
            <Link
              href={`/docs/components/${component.name}`}
              className="flex items-center justify-between px-4 py-3 text-sm font-medium capitalize text-foreground transition-colors duration-fast ease-signature hover:bg-secondary"
            >
              {component.name}
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}
