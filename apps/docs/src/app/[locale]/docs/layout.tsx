import { useTranslations } from "next-intl";
import registryIndex from "@ravan-ui/registry/registry.json";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@ravan-ui/registry/sidebar";
import { DocsSidebar } from "@/components/docs-sidebar";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("nav");
  const components = registryIndex.components.filter(({ type }) => type === "ui");

  return (
    <SidebarProvider>
      <DocsSidebar components={components.map(({ name }) => ({ name }))} />
      <SidebarInset>
        <div className="flex items-center gap-2 border-b border-border px-4 py-2 md:hidden">
          <SidebarTrigger label={t("toggleSidebar")} />
          <span className="text-sm font-medium text-foreground">{t("docs")}</span>
        </div>
        <div className="mx-auto w-full max-w-3xl px-6 py-10">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
