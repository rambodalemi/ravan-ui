import { faIR, getDateLib } from "@daypicker/persian";
import { toLatinDigits, toLocaleDigits, type PersianLocale } from "@/lib/persian";

export interface JalaliDate {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
}

export type DateField = "from" | "to";
export type DateProblem = "invalid" | "min" | "max" | "disabled" | "order";

export interface DateLimits {
  min?: string;
  max?: string;
  isDateDisabled?: (date: string) => boolean;
}

export interface JalaliDateRange {
  from: string | null;
  to: string | null;
}

const MIN_YEAR = 1200;
const MAX_YEAR = 1500;

const lib = getDateLib({ locale: faIR, weekStartsOn: 6, numerals: "latn" });

const MONTHS: Record<PersianLocale, string[]> = {
  fa: "فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند".split(" "),
  en: "Farvardin Ordibehesht Khordad Tir Mordad Shahrivar Mehr Aban Azar Dey Bahman Esfand".split(" "),
};
const WEEKDAYS: Record<PersianLocale, string[]> = {
  fa: "یکشنبه دوشنبه سه‌شنبه چهارشنبه پنجشنبه جمعه شنبه".split(" "),
  en: "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" "),
};

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** Reads the local calendar day of a Date. */
export function dateToIso(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Returns local noon, so daylight saving changes never move the date to another day. */
export function isoToDate(iso: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return dateToIso(date) === iso ? date : null;
}

export function todayIso(): string {
  return dateToIso(new Date());
}

export function isoToJalali(iso: string | null | undefined): JalaliDate | null {
  const date = isoToDate(iso);
  if (!date) return null;
  return { year: lib.getYear(date), month: lib.getMonth(date) + 1, day: Number(lib.format(date, "d")) };
}

/** Returns null for dates that do not exist, such as 30 Esfand of a common year. */
export function jalaliToIso({ year, month, day }: JalaliDate): string | null {
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const iso = dateToIso(lib.newDate(year, month - 1, day));
  const actual = isoToJalali(iso);
  return actual?.year === year && actual.month === month && actual.day === day ? iso : null;
}

/** Keeps digits and date separators from typed or pasted text, as Latin digits. */
export function cleanDateText(text: string): string {
  return toLatinDigits(text)
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[^\d/.\- ]/g, "")
    .slice(0, 14);
}

/** Reads 1405/10/6, 1405-10-06 and 14051006, in any of the three digit sets. */
export function parseJalaliDate(text: string): { iso: string | null; isFinished: boolean } {
  const clean = cleanDateText(text).trim();
  const match = /^(\d{4})(\d{2})(\d{2})$/.exec(clean) ?? /^(\d{4})[/.\- ]+(\d{1,2})[/.\- ]+(\d{1,2})$/.exec(clean);
  if (!match) return { iso: null, isFinished: false };
  const iso = jalaliToIso({ year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) });
  return { iso, isFinished: match[3]!.length === 2 };
}

export function formatJalali(iso: string | null | undefined, locale: PersianLocale = "fa"): string {
  const date = isoToJalali(iso);
  return date ? toLocaleDigits(`${date.year}/${pad(date.month)}/${pad(date.day)}`, locale) : "";
}

export function getMonthName(date: Date, locale: PersianLocale = "fa"): string {
  return MONTHS[locale][lib.getMonth(date)]!;
}

export function getWeekdayName(date: Date, locale: PersianLocale = "fa"): string {
  return WEEKDAYS[locale][date.getDay()]!;
}

/** Builds "یکشنبه ۶ دی ۱۴۰۵" from parts, because browsers order the parts of a full Persian date differently. */
export function formatJalaliLong(iso: string | null | undefined, locale: PersianLocale = "fa"): string {
  const date = isoToDate(iso);
  const jalali = isoToJalali(iso);
  if (!date || !jalali) return "";
  const { day, year } = jalali;
  return toLocaleDigits(`${getWeekdayName(date, locale)} ${day} ${getMonthName(date, locale)} ${year}`, locale);
}

export function findDateProblem(iso: string, { min, max, isDateDisabled }: DateLimits): DateProblem | null {
  if (min && iso < min) return "min";
  if (max && iso > max) return "max";
  return isDateDisabled?.(iso) ? "disabled" : null;
}

export interface ResolvedDates {
  value: JalaliDateRange;
  problems: Record<DateField, { kind: DateProblem; isFinished: boolean } | null>;
}

/** Turns the text of both fields into a value. A field with a problem contributes null. */
export function resolveDateTexts(texts: Record<DateField, string>, limits: DateLimits): ResolvedDates {
  const resolved: ResolvedDates = { value: { from: null, to: null }, problems: { from: null, to: null } };
  for (const field of ["from", "to"] as const) {
    if (texts[field].trim() === "") continue;
    const { iso, isFinished } = parseJalaliDate(texts[field]);
    const kind = iso ? findDateProblem(iso, limits) : "invalid";
    if (kind) resolved.problems[field] = { kind, isFinished };
    else resolved.value[field] = iso;
  }
  const { from, to } = resolved.value;
  if (from && to && to < from) {
    resolved.value.to = null;
    resolved.problems.to = { kind: "order", isFinished: true };
  }
  return resolved;
}

/** Starts a new range, or completes the open one when the day is not before its start. */
export function pickRangeDay({ from, to }: JalaliDateRange, day: string): JalaliDateRange {
  return from && !to && day >= from ? { from, to: day } : { from: day, to: null };
}
