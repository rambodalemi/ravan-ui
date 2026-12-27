"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@ravan-ui/registry/sidebar";

interface DocsSidebarProps {
  components: { name: string }[];
}

const GETTING_STARTED = [
  { key: "introduction", href: "/docs" },
  { key: "installation", href: "/docs/installation" },
];

const GUIDES = [
  { key: "rtl", href: "/docs/rtl" },
  { key: "theming", href: "/docs/theming" },
  { key: "cli", href: "/docs/cli" },
];

export function DocsSidebar({ components }: DocsSidebarProps) {
  const t = useTranslations("docs.nav");
  const tComponents = useTranslations("components.names");
  const tNav = useTranslations("nav");
  const pathname = usePathname();

  return (
    <Sidebar label={tNav("docs")} description={tNav("sidebarDescription")} style={{ top: "3.5rem" }}>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("gettingStarted")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {GETTING_STARTED.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href}>
                    <Link href={item.href}>{t(item.key)}</Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t("guides")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {GUIDES.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={pathname === item.href}>
                    <Link href={item.href}>{t(item.key)}</Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t("components")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {components.map((component) => {
                const href = `/docs/components/${component.name}`;
                return (
                  <SidebarMenuItem key={component.name}>
                    <SidebarMenuButton asChild isActive={pathname === href}>
                      <Link href={href}>{tComponents(component.name)}</Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail label={tNav("toggleSidebar")} />
    </Sidebar>
  );
}
