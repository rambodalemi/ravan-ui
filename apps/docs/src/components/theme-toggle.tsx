"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Moon, Sun } from "lucide-react";
import { Button } from "@ravan-ui/registry/button";

export function ThemeToggle() {
  const t = useTranslations("common");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("ravan-ui-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldBeDark = stored ? stored === "dark" : prefersDark;
    // Reads localStorage/matchMedia, both client-only — this can't be a lazy useState
    // initializer without mismatching the server-rendered (light) markup on hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(shouldBeDark);
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("ravan-ui-theme", next ? "dark" : "light");
  }

  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={t("toggleTheme")}>
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}
