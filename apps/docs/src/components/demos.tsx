"use client";

import { useTranslations } from "next-intl";
import { Button } from "@ravan-ui/registry/button";
import { Input } from "@ravan-ui/registry/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ravan-ui/registry/select";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@ravan-ui/registry/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@ravan-ui/registry/tooltip";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@ravan-ui/registry/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ravan-ui/registry/tabs";
import { Toaster } from "@ravan-ui/registry/toast/toaster";
import { toast } from "@ravan-ui/registry/toast/use-toast";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarInset,
  SidebarProvider,
} from "@ravan-ui/registry/sidebar";

export function ButtonDemo() {
  const t = useTranslations("demo.button");
  return (
    <div className="flex flex-wrap gap-3">
      <Button>{t("default")}</Button>
      <Button variant="secondary">{t("secondary")}</Button>
      <Button variant="outline">{t("outline")}</Button>
      <Button variant="ghost">{t("ghost")}</Button>
      <Button variant="destructive">{t("destructive")}</Button>
    </div>
  );
}

export function InputDemo() {
  const t = useTranslations("demo.input");
  return (
    <div className="grid w-full max-w-xs gap-1.5">
      <label htmlFor="demo-email" className="text-sm font-medium text-foreground">
        {t("label")}
      </label>
      <Input id="demo-email" type="email" placeholder={t("placeholder")} />
    </div>
  );
}

export function SelectDemo() {
  const t = useTranslations("demo.select");
  return (
    <Select defaultValue="comfortable">
      <SelectTrigger className="w-56">
        <SelectValue placeholder={t("placeholder")} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="compact">{t("compact")}</SelectItem>
        <SelectItem value="comfortable">{t("comfortable")}</SelectItem>
        <SelectItem value="spacious">{t("spacious")}</SelectItem>
      </SelectContent>
    </Select>
  );
}

export function DialogDemo() {
  const t = useTranslations("demo.dialog");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">{t("trigger")}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t("cancel")}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>{t("confirm")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TooltipDemo() {
  const t = useTranslations("demo.tooltip");
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost">{t("trigger")}</Button>
        </TooltipTrigger>
        <TooltipContent>{t("label")}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function CardDemo() {
  const t = useTranslations("demo.card");
  return (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{t("body")}</p>
      </CardContent>
      <CardFooter>
        <Button size="sm">{t("action")}</Button>
      </CardFooter>
    </Card>
  );
}

export function TabsDemo() {
  const t = useTranslations("demo.tabs");
  return (
    <Tabs defaultValue="account" className="w-full max-w-sm">
      <TabsList>
        <TabsTrigger value="account">{t("account")}</TabsTrigger>
        <TabsTrigger value="password">{t("password")}</TabsTrigger>
      </TabsList>
      <TabsContent value="account">{t("accountBody")}</TabsContent>
      <TabsContent value="password">{t("passwordBody")}</TabsContent>
    </Tabs>
  );
}

export function SidebarDemo() {
  const t = useTranslations("demo.sidebar");
  return (
    <div className="h-72 max-w-md overflow-hidden rounded-md border border-border">
      <SidebarProvider className="h-full min-h-0">
        <Sidebar collapsible="none">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>{t("groupLabel")}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive>{t("itemOne")}</SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton>{t("itemTwo")}</SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="h-full min-h-0">
          <div className="p-4 text-sm text-muted-foreground">{t("content")}</div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

export function ToastDemo() {
  const t = useTranslations("demo.toast");
  return (
    <>
      <Button
        onClick={() =>
          toast({ title: t("title"), description: t("description") })
        }
      >
        {t("trigger")}
      </Button>
      <Toaster />
    </>
  );
}
