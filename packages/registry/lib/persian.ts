export type PersianLocale = "fa" | "en";

export const PERSIAN_GROUP_SEPARATOR = "\u066C";
export const PERSIAN_DECIMAL_SEPARATOR = "\u066B";

/** The only place the toman-to-rial factor lives. Change it here if redenomination takes effect. */
export const RIALS_PER_TOMAN = 10;

const PERSIAN_ZERO = 0x06f0;
const ARABIC_ZERO = 0x0660;

export function toLatinDigits(text: string): string {
  return text.replace(/[\u06F0-\u06F9\u0660-\u0669]/g, (char) => {
    const code = char.charCodeAt(0);
    return String(code - (code >= PERSIAN_ZERO ? PERSIAN_ZERO : ARABIC_ZERO));
  });
}

export function toPersianDigits(value: string | number): string {
  return toLatinDigits(String(value)).replace(/[0-9]/g, (digit) => String.fromCharCode(PERSIAN_ZERO + Number(digit)));
}

export function toLocaleDigits(value: string | number, locale: PersianLocale = "fa"): string {
  return locale === "fa" ? toPersianDigits(value) : toLatinDigits(String(value));
}

const COMMAS = /[,\u066C\u060C]/g;
const SPACING = /[\s\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;

/** Reduces typed or pasted number text to Latin digits, "." and "-". Persian typists also use "/" as the decimal sign. Other characters are kept so callers can reject them. */
export function normalizeNumberText(text: string): string {
  return toLatinDigits(text)
    .replace(COMMAS, "")
    .replace(SPACING, "")
    .replace(/[\u066B/]/g, ".")
    .replace(/[\u2212\u2013]/g, "-");
}

/** Digits with the commas, decimal and minus signs as typed, so a field can show a number it refuses. Null for other text. */
export function readRefusedNumber(text: string): string | null {
  const draft = toLatinDigits(text).replace(SPACING, "");
  return /^[\d.,\u066C\u060C/\u066B\u2212\u2013-]+$/.test(draft) && /\D/.test(draft) ? draft : null;
}

/** Returns null for empty, incomplete ("-"), malformed or non-finite input. */
export function parseNumber(text: string): number | null {
  const normalized = normalizeNumberText(text);
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return value === 0 ? 0 : value;
}

/** Decimal text of a number, without exponent notation. */
export function numberToPlainText(value: number): string {
  const match = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(String(value));
  if (!match) return String(value === 0 ? 0 : value);
  const digits = `${match[2]}${match[3] ?? ""}`;
  const point = 1 + Number(match[4]);
  const body = point <= 0 ? `0.${"0".repeat(-point)}${digits}` : digits.padEnd(point, "0");
  return `${match[1]}${body}`;
}

/** Formats normalized number text, keeping unfinished states such as "-" and "1." intact. */
export function formatNumberText(
  text: string,
  { locale = "fa", grouping = true }: { locale?: PersianLocale; grouping?: boolean } = {},
): string {
  const [integer = "", fraction] = text.split(".");
  const groupSeparator = locale === "fa" ? PERSIAN_GROUP_SEPARATOR : ",";
  const decimalSeparator = locale === "fa" ? PERSIAN_DECIMAL_SEPARATOR : ".";
  const grouped = grouping ? integer.replace(/\B(?=(\d{3})+$)/g, groupSeparator) : integer;
  return toLocaleDigits(fraction === undefined ? grouped : `${grouped}${decimalSeparator}${fraction}`, locale);
}

export function formatNumber(value: number, options?: { locale?: PersianLocale; grouping?: boolean }): string {
  return formatNumberText(numberToPlainText(value), options);
}

/** Replaces Arabic yeh and kaf with their Persian forms. Safe for stored text. */
export function normalizePersianText(text: string): string {
  return text.replace(/[\u064A\u0649]/g, "\u06CC").replace(/\u0643/g, "\u06A9");
}

/** Folds spelling variants, marks, digits and separators so equal-looking text compares equal in search. */
export function toSearchKey(text: string): string {
  return toLatinDigits(normalizePersianText(text))
    .replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u06CC")
    .replace(/[\u0629\u06C0]/g, "\u0647")
    .replace(/(\d)[,\u066C](?=\d)/g, "$1")
    .replace(/\u066B/g, ".")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const collator = new Intl.Collator("fa", { numeric: true });

export function comparePersian(a: string, b: string): number {
  return collator.compare(toLatinDigits(normalizePersianText(a)), toLatinDigits(normalizePersianText(b)));
}

export interface IranianMobile {
  /** Local form in Latin digits, possibly incomplete: "0912". */
  partial: string;
  /** "+989121234567", or null until the number is complete. */
  e164: string | null;
  isValid: boolean;
  /** False once no further digits could make the number valid. */
  isPossible: boolean;
}

/** Reads a mobile number typed or pasted in local, +98 or 0098 form. Checks structure only, not operator prefixes. */
export function parseIranianMobile(text: string): IranianMobile {
  const compact = toLatinDigits(text).replace(/[^\d+]/g, "");
  const digits = compact.replace(/\+/g, "");
  const international = compact.startsWith("+") ? `+${digits}` : digits;

  let subscriber: string | null = null;
  const prefixed = /^(?:\+98|0098)0?([1-9]\d*)$/.exec(international);
  if (prefixed) subscriber = prefixed[1]!;
  else if (/^0?989\d{9}$/.test(digits) && !compact.startsWith("+")) subscriber = digits.slice(-10);
  else if (/^9/.test(international)) subscriber = digits;

  const partial = subscriber === null ? international : `0${subscriber}`;
  const isValid = /^09\d{9}$/.test(partial);
  return {
    partial,
    e164: isValid ? `+98${partial.slice(1)}` : null,
    isValid,
    isPossible: /^(0(9\d{0,9})?)?$/.test(partial) || /^(\+(9(80?)?)?|00(9(80?)?)?|0989\d{8,9})$/.test(partial),
  };
}

export function isIranianMobile(text: string): boolean {
  return parseIranianMobile(text).isValid;
}

/** Groups local digits as 0912 123 4567. */
export function formatIranianMobile(text: string, locale: PersianLocale = "fa"): string {
  const { partial } = parseIranianMobile(text);
  if (!partial.startsWith("09")) return toLocaleDigits(partial, locale);
  const groups = [partial.slice(0, 4), partial.slice(4, 7), partial.slice(7)].filter(Boolean);
  return toLocaleDigits(groups.join(" "), locale);
}

function assertSafeInteger(value: number) {
  if (!Number.isSafeInteger(value)) throw new RangeError(`Expected a safe integer, received ${value}`);
}

export function tomanToRial(toman: number): number {
  assertSafeInteger(toman);
  const rial = toman * RIALS_PER_TOMAN;
  assertSafeInteger(rial);
  return rial;
}

/** The result has a fraction when the rial amount is not a whole number of toman. */
export function rialToToman(rial: number): number {
  assertSafeInteger(rial);
  return rial / RIALS_PER_TOMAN;
}

const WORDS = {
  fa: {
    small:
      "صفر یک دو سه چهار پنج شش هفت هشت نه ده یازده دوازده سیزده چهارده پانزده شانزده هفده هجده نوزده".split(" "),
    tens: "بیست سی چهل پنجاه شصت هفتاد هشتاد نود".split(" "),
    hundreds: "صد دویست سیصد چهارصد پانصد ششصد هفتصد هشتصد نهصد".split(" "),
    scales: ["", "هزار", "میلیون", "میلیارد", "تریلیون", "کوادریلیون"],
    negative: "منفی",
    unit: "تومان",
  },
  en: {
    small: (
      "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen " +
      "seventeen eighteen nineteen"
    ).split(" "),
    tens: "twenty thirty forty fifty sixty seventy eighty ninety".split(" "),
    hundreds: "one two three four five six seven eight nine".split(" ").map((word) => `${word} hundred`),
    scales: ["", "thousand", "million", "billion", "trillion", "quadrillion"],
    negative: "minus",
    unit: "toman",
  },
} as const;

function groupToWords(value: number, locale: PersianLocale): string {
  const words = WORDS[locale];
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds > 0) parts.push(words.hundreds[hundreds - 1]!);
  if (rest > 0 && rest < 20) parts.push(words.small[rest]!);
  if (rest >= 20) {
    const ten = words.tens[Math.floor(rest / 10) - 2]!;
    const one = rest % 10 > 0 ? words.small[rest % 10]! : "";
    if (locale === "en") parts.push(one ? `${ten}-${one}` : ten);
    else parts.push(ten, ...(one ? [one] : []));
  }
  return parts.join(locale === "fa" ? " و " : " ");
}

export function numberToWords(value: number, locale: PersianLocale = "fa"): string {
  assertSafeInteger(value);
  const words = WORDS[locale];
  if (value === 0) return words.small[0]!;
  const parts: string[] = [];
  let rest = Math.abs(value);
  for (let scale = 0; rest > 0; scale++) {
    const group = rest % 1000;
    if (group > 0) parts.unshift(`${groupToWords(group, locale)} ${words.scales[scale]}`.trim());
    rest = Math.floor(rest / 1000);
  }
  const text = parts.join(locale === "fa" ? " و " : " ");
  return value < 0 ? `${words.negative} ${text}` : text;
}

export function tomanToWords(toman: number, locale: PersianLocale = "fa"): string {
  return `${numberToWords(toman, locale)} ${WORDS[locale].unit}`;
}

const SIGNIFICANT = /[\d\u06F0-\u06F9\u0660-\u0669./\u066B+\u2212\u2013-]/;

const SIGNIFICANT_OR_COMMA = new RegExp(`${SIGNIFICANT.source}|${COMMAS.source}`);

function countSignificant(text: string, pattern = SIGNIFICANT): number {
  return Array.from(text).filter((char) => pattern.test(char)).length;
}

export interface FormattedEdit {
  text: string;
  /** Significant characters to the right of the caret, used to restore it after formatting. */
  afterCaret: number;
}

/** Interprets an edit to formatted text. Deleting only a separator deletes the digit next to it instead. */
export function readFormattedEdit(
  previous: string,
  next: string,
  caret: number,
  inputType: string | undefined,
): FormattedEdit {
  const deleting = inputType?.startsWith("delete") ?? false;
  if (deleting && next.length < previous.length && countSignificant(previous) === countSignificant(next)) {
    const before = Array.from(next.slice(0, caret));
    const after = Array.from(next.slice(caret));
    if (inputType === "deleteContentForward") {
      const index = after.findIndex((char) => SIGNIFICANT.test(char));
      if (index >= 0) after.splice(index, 1);
    } else {
      const index = before.map((char) => SIGNIFICANT.test(char)).lastIndexOf(true);
      if (index >= 0) before.splice(index, 1);
    }
    const tail = after.join("");
    return { text: before.join("") + tail, afterCaret: countSignificant(tail) };
  }
  return { text: next, afterCaret: countSignificant(next.slice(caret)) };
}

export interface NumberEdit extends FormattedEdit {
  /** "unfinished" commas can still become valid grouping. */
  commas: "grouping" | "unfinished" | "invalid";
}

function readCommas(text: string): NumberEdit["commas"] {
  const draft = toLatinDigits(text)
    .replace(COMMAS, ",")
    .replace(/[\u066B/]/g, ".")
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/[^\d,.-]/g, "");
  if (!draft.includes(",") || /^-?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(draft)) return "grouping";
  return /^-?[1-9]\d{0,2}(,\d{3})*,\d{0,2}$/.test(draft) ? "unfinished" : "invalid";
}

/** Reads an edit to a number field, telling commas the user entered from the ones the field inserted. Commas stay in the text only while they are not valid grouping. */
export function readNumberEdit({
  previous,
  next,
  caret,
  inputType,
  previousRefused,
  pasteStart,
  commaIsDecimal = false,
}: {
  previous: string;
  next: string;
  caret: number;
  inputType: string | undefined;
  /** True when the previous text is shown exactly as entered. */
  previousRefused: boolean;
  /** Where the selection started when the text was pasted, or null. */
  pasteStart: number | null;
  commaIsDecimal?: boolean;
}): NumberEdit {
  const withoutCommas = (text: string) => text.replace(COMMAS, "");
  const pasted = inputType === "insertFromPaste" || (inputType === undefined && pasteStart !== null);
  let tail = next.slice(caret);
  let head = next.slice(0, caret);
  let start = head.length;

  if (inputType?.startsWith("delete")) {
    if (!previousRefused) {
      const edit = readFormattedEdit(previous, next, caret, inputType);
      return { ...edit, text: withoutCommas(edit.text), commas: "grouping" };
    }
  } else if (pasted && pasteStart !== null) {
    start = Math.min(pasteStart, caret);
  } else {
    const limit = Math.min(caret, Math.max(0, previous.length - tail.length));
    start = 0;
    while (start < limit && previous[start] === next[start]) start++;
  }

  let inserted = head.slice(start);
  const typed = !pasted && inserted.length <= 1;
  if (typed && commaIsDecimal && /[,\u060C]/.test(inserted)) {
    inserted = ".";
    head = head.slice(0, start) + inserted;
  }

  let commas = readCommas(head + tail);
  const enteredComma = inserted.search(COMMAS) >= 0;
  if (!previousRefused && (!enteredComma || commas === "invalid" || (commas === "unfinished" && !typed))) {
    head = withoutCommas(head.slice(0, start)) + inserted;
    tail = withoutCommas(tail);
    commas = readCommas(head + tail);
  }
  if (commas === "unfinished" && !typed) commas = "invalid";
  if (commas === "grouping") return { text: withoutCommas(head + tail), afterCaret: countSignificant(tail), commas };
  return { text: head + tail, afterCaret: countSignificant(tail, SIGNIFICANT_OR_COMMA), commas };
}

/** The caret index that leaves the given number of significant characters to its right. Commas count only in text shown exactly as entered. */
export function caretPosition(formatted: string, afterCaret: number, exact = false): number {
  const pattern = exact ? SIGNIFICANT_OR_COMMA : SIGNIFICANT;
  let position = formatted.length;
  let remaining = afterCaret;
  while (position > 0 && (remaining > 0 || !pattern.test(formatted[position - 1]!))) {
    if (pattern.test(formatted[position - 1]!)) remaining--;
    position--;
  }
  return position;
}
