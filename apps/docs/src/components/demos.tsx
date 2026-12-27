"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createDataTableColumns, DataTable } from "@ravan-ui/registry/data-table";
import { IranianPhoneInput } from "@ravan-ui/registry/iranian-phone-input";
import { JalaliDatePicker, type JalaliDateRange } from "@ravan-ui/registry/jalali-date-picker";
import { formatJalali, todayIso } from "@ravan-ui/registry/jalali-date-picker/jalali-date";
import { OtpInput } from "@ravan-ui/registry/otp-input";
import { PersianNumberInput } from "@ravan-ui/registry/persian-number-input";
import { TomanInput, tomanToRial } from "@ravan-ui/registry/toman-input";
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
import { formatIranianMobile, toLocaleDigits, type PersianLocale } from "@/lib/persian";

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
      <DialogContent closeLabel={t("close")}>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t("cancel")}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive">{t("confirm")}</Button>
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
      <Toaster closeLabel={t("close")} label={t("label")} viewportLabel={t("viewport", { hotkey: "{hotkey}" })} />
    </>
  );
}

function DemoField({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function StoredValue({ label, value }: { label?: string; value: unknown }) {
  const t = useTranslations("demo");
  return (
    <p className="text-xs text-muted-foreground">
      {label ?? t("stored")}:{" "}
      <code dir="ltr" className="inline-block font-mono text-foreground">
        {JSON.stringify(value)}
      </code>
    </p>
  );
}

export function DirectionDemo() {
  const t = useTranslations("demo.direction");
  return (
    <Tabs defaultValue="one" className="w-full max-w-sm">
      <TabsList>
        <TabsTrigger value="one">{t("tabs.one")}</TabsTrigger>
        <TabsTrigger value="two">{t("tabs.two")}</TabsTrigger>
        <TabsTrigger value="three">{t("tabs.three")}</TabsTrigger>
      </TabsList>
      {["one", "two", "three"].map((value) => (
        <TabsContent key={value} value={value}>
          {t("body")}
        </TabsContent>
      ))}
    </Tabs>
  );
}

function isFriday(date: string): boolean {
  return new Date(`${date}T12:00:00`).getDay() === 5;
}

export function JalaliDatePickerDemo() {
  const t = useTranslations("demo.jalaliDatePicker");
  const locale = useLocale() as PersianLocale;
  const [today] = useState(todayIso);
  const [date, setDate] = useState<string | null>(null);
  const [stay, setStay] = useState<JalaliDateRange>({ from: null, to: null });
  return (
    <div className="grid max-w-md gap-8">
      <div className="grid gap-2">
        <DemoField label={t("single")} htmlFor="demo-date" hint={t("hint")}>
          <JalaliDatePicker
            id="demo-date"
            locale={locale}
            min={today}
            isDateDisabled={isFriday}
            value={date}
            onValueChange={setDate}
          />
        </DemoField>
        <StoredValue value={date} />
      </div>
      <div className="grid gap-2">
        <DemoField label={t("range")} htmlFor="demo-stay">
          <JalaliDatePicker
            id="demo-stay"
            mode="range"
            aria-label={t("range")}
            locale={locale}
            value={stay}
            onValueChange={setStay}
          />
        </DemoField>
        <StoredValue value={stay} />
      </div>
    </div>
  );
}

export function TomanInputDemo() {
  const t = useTranslations("demo.tomanInput");
  const locale = useLocale() as PersianLocale;
  const [amount, setAmount] = useState<number | null>(1250000);
  return (
    <div className="grid max-w-xs gap-2">
      <DemoField label={t("label")} htmlFor="demo-amount" hint={t("hint")}>
        <TomanInput
          id="demo-amount"
          locale={locale}
          min={50_000}
          max={500_000_000}
          value={amount}
          onValueChange={setAmount}
        />
      </DemoField>
      <StoredValue value={amount} />
      <StoredValue label={t("rial")} value={amount === null || amount > 500_000_000 ? null : tomanToRial(amount)} />
    </div>
  );
}

export function PersianNumberInputDemo() {
  const t = useTranslations("demo.numberInput");
  const locale = useLocale() as PersianLocale;
  const [weight, setWeight] = useState<number | null>(2.5);
  const [people, setPeople] = useState<number | null>(2);
  const [temperature, setTemperature] = useState<number | null>(-18);
  return (
    <div className="grid max-w-xs gap-6">
      <DemoField label={t("weight")} htmlFor="demo-weight">
        <PersianNumberInput
          id="demo-weight"
          locale={locale}
          min={0}
          max={30}
          step={0.5}
          maxDecimals={2}
          value={weight}
          onValueChange={setWeight}
        />
        <StoredValue value={weight} />
      </DemoField>
      <DemoField label={t("people")} htmlFor="demo-people">
        <PersianNumberInput
          id="demo-people"
          locale={locale}
          min={1}
          max={9}
          maxDecimals={0}
          showSteppers
          value={people}
          onValueChange={setPeople}
        />
        <StoredValue value={people} />
      </DemoField>
      <DemoField label={t("temperature")} htmlFor="demo-temperature">
        <PersianNumberInput
          id="demo-temperature"
          locale={locale}
          value={temperature}
          onValueChange={setTemperature}
        />
        <StoredValue value={temperature} />
      </DemoField>
    </div>
  );
}

const OTP_CODE = "482917";
const RESEND_SECONDS = 120;

export function OtpInputDemo() {
  const t = useTranslations("demo.otpInput");
  const locale = useLocale() as PersianLocale;
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "wrong" | "right">("idle");
  const [seconds, setSeconds] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (seconds === 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const time = toLocaleDigits(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`, locale);

  return (
    <div className="grid max-w-sm gap-4">
      <DemoField
        label={t("label")}
        htmlFor="demo-otp"
        hint={t("hint", {
          mobile: `\u2066${formatIranianMobile("+989121234567", locale)}\u2069`,
          code: toLocaleDigits(OTP_CODE, locale),
        })}
      >
        <OtpInput
          id="demo-otp"
          locale={locale}
          value={code}
          error={status === "wrong" ? t("error") : undefined}
          onValueChange={(next) => {
            setCode(next);
            setStatus("idle");
          }}
          onComplete={(next) => setStatus(next === OTP_CODE ? "right" : "wrong")}
        />
      </DemoField>
      {status === "right" ? (
        <p role="status" className="text-sm font-medium text-accent">
          {t("success")}
        </p>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-start tabular-nums"
          disabled={seconds > 0}
          onClick={() => {
            setCode("");
            setStatus("idle");
            setSeconds(RESEND_SECONDS);
          }}
        >
          {seconds > 0 ? t("countdown", { time }) : t("resend")}
        </Button>
      )}
      <StoredValue value={code} />
    </div>
  );
}

export function IranianPhoneInputDemo() {
  const t = useTranslations("demo.phoneInput");
  const locale = useLocale() as PersianLocale;
  const [mobile, setMobile] = useState<string | null>(null);
  const [partial, setPartial] = useState("");
  return (
    <div className="grid max-w-xs gap-2">
      <DemoField label={t("label")} htmlFor="demo-mobile">
        <IranianPhoneInput
          id="demo-mobile"
          locale={locale}
          value={mobile}
          onValueChange={setMobile}
          onPartialChange={(state) => setPartial(state.partial)}
        />
      </DemoField>
      <StoredValue value={mobile} />
      <StoredValue label={t("partial")} value={partial} />
    </div>
  );
}

type OrderStatus = "paid" | "pending" | "returned";

interface Order {
  id: string;
  number: number;
  customer: string;
  city: string;
  date: string;
  amount: number;
  status: OrderStatus;
}

const CUSTOMERS = [
  ["پریسا رضایی", "Parisa Rezaei"],
  ["علی محمدی", "Ali Mohammadi"],
  ["گلناز کریمی", "Golnaz Karimi"],
  ["آرش نیک‌نام", "Arash Niknam"],
  ["چنگیز وثوقی", "Changiz Vosoughi"],
  ["ژاله صادقی", "Zhaleh Sadeghi"],
  ["کامران یوسفی", "Kamran Yousefi"],
  ["ثریا قاسمی", "Soraya Ghasemi"],
];
const CITIES = [
  ["تهران", "Tehran"],
  ["اصفهان", "Isfahan"],
  ["شیراز", "Shiraz"],
  ["تبریز", "Tabriz"],
  ["یزد", "Yazd"],
];
const STATUSES: OrderStatus[] = ["paid", "paid", "pending", "paid", "returned"];

function createOrders(locale: PersianLocale): Order[] {
  const language = locale === "fa" ? 0 : 1;
  return Array.from({ length: 24 }, (_, index) => ({
    id: String(index),
    number: 10248 + index,
    customer: CUSTOMERS[(index * 3) % CUSTOMERS.length]![language]!,
    city: CITIES[(index * 2) % CITIES.length]![language]!,
    date: `2026-12-${String(27 - index).padStart(2, "0")}`,
    amount: 185_000 + ((index * 7919) % 97) * 48_500,
    status: STATUSES[index % STATUSES.length]!,
  }));
}

const orderColumns = createDataTableColumns<Order>();
type TableState = "data" | "loading" | "empty" | "error";

export function DataTableDemo() {
  const t = useTranslations("demo.dataTable");
  const locale = useLocale() as PersianLocale;
  const [state, setState] = useState<TableState>("data");
  const orders = useMemo(() => createOrders(locale), [locale]);
  const columns = useMemo(
    () =>
      orderColumns.columns([
        orderColumns.accessor("customer", { header: t("customer"), size: 160 }),
        orderColumns.accessor("number", {
          header: t("number"),
          meta: { numeric: true },
          cell: ({ getValue }) => toLocaleDigits(getValue(), locale),
        }),
        orderColumns.accessor("city", { header: t("city") }),
        orderColumns.accessor("date", {
          header: t("date"),
          meta: { numeric: true, filterText: (value) => formatJalali(String(value)) },
          cell: ({ getValue }) => <bdi dir="ltr">{formatJalali(getValue(), locale)}</bdi>,
        }),
        orderColumns.accessor("amount", { header: t("amount"), meta: { numeric: true } }),
        orderColumns.accessor("status", {
          header: t("status"),
          meta: { filterText: (value) => t(`statuses.${value as OrderStatus}`) },
          cell: ({ getValue }) => t(`statuses.${getValue()}`),
        }),
      ]),
    [locale, t],
  );

  return (
    <DataTable
      label={t("label")}
      locale={locale}
      columns={columns}
      data={state === "data" ? orders : []}
      getRowId={(order) => order.id}
      selectable
      stickyColumns={{ start: ["customer"] }}
      loading={state === "loading"}
      error={state === "error"}
      onRetry={() => setState("data")}
      toolbar={
        <Select value={state} onValueChange={(value) => setState(value as TableState)}>
          <SelectTrigger className="w-28" aria-label={t("state")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["data", "loading", "empty", "error"] as const).map((value) => (
              <SelectItem key={value} value={value}>
                {t(`states.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    />
  );
}
