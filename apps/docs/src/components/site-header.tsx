import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  const t = useTranslations("nav");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="shrink-0 whitespace-nowrap font-display text-lg font-semibold text-foreground">
          Ravan UI
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="hidden text-muted-foreground transition-colors duration-fast ease-signature hover:text-foreground sm:inline">
            {t("home")}
          </Link>
          <Link
            href="/docs"
            className="text-muted-foreground transition-colors duration-fast ease-signature hover:text-foreground"
          >
            {t("docs")}
          </Link>
          <a
            href="https://github.com/rambodalemi/ravan-ui"
            target="_blank"
            rel="noreferrer"
            className="hidden text-muted-foreground transition-colors duration-fast ease-signature hover:text-foreground sm:inline"
          >
            {t("github")}
          </a>
          <LocaleSwitcher />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
