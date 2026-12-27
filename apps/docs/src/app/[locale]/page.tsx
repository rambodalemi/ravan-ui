import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@ravan-ui/registry/button";
import { ParcelForm } from "@/components/parcel-form";

const REASONS = ["value", "direction", "ownership", "agents"] as const;

/** A band of eight-point stars made from two overlapping squares. */
function StarBand() {
  return (
    <svg aria-hidden="true" className="h-8 w-full text-input opacity-50">
      <defs>
        <pattern id="star-band" width="32" height="32" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="7" y="7" width="18" height="18" />
            <rect x="7" y="7" width="18" height="18" transform="rotate(45 16 16)" />
            <path d="M0 16h3.27M28.73 16H32" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="32" fill="url(#star-band)" />
    </svg>
  );
}

export default function HomePage() {
  const t = useTranslations("home");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_28rem] lg:gap-16">
        <div className="lg:pt-10">
          <h1 className="max-w-xl font-display text-4xl font-semibold text-foreground sm:text-5xl">{t("title")}</h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">{t("subtitle")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="outline" size="lg">
              <Link href="/docs">{t("cta")}</Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href="/docs/components">{t("components")}</Link>
            </Button>
          </div>
        </div>
        <ParcelForm />
      </div>

      <div className="mt-16">
        <StarBand />
      </div>

      <section className="mt-12 grid gap-8 lg:grid-cols-[1fr_2fr]">
        <h2 className="font-display text-2xl font-semibold text-foreground">{t("reasonsTitle")}</h2>
        <dl className="divide-y divide-border border-y border-border">
          {REASONS.map((key) => (
            <div key={key} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="font-medium text-foreground">{t(`reasons.${key}.title`)}</dt>
              <dd className="text-muted-foreground">{t(`reasons.${key}.body`)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
