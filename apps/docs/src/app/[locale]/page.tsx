import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@ravan-ui/registry/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@ravan-ui/registry/card";

export default function HomePage() {
  const t = useTranslations("home");

  const pillars = ["rtl", "ai", "identity"] as const;

  return (
    <main className="mx-auto max-w-5xl px-4 py-16">
      <p className="font-mono text-sm uppercase tracking-wider text-primary">{t("kicker")}</p>
      <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold text-foreground sm:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">{t("subtitle")}</p>
      <div className="mt-8 flex gap-3">
        <Button asChild size="lg">
          <Link href="/docs">{t("cta")}</Link>
        </Button>
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-3">
        {pillars.map((key) => (
          <Card key={key}>
            <CardHeader>
              <CardTitle className="text-base">{t(`pillars.${key}.title`)}</CardTitle>
              <CardDescription>{t(`pillars.${key}.body`)}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </main>
  );
}
