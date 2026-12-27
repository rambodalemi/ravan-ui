import { describe, expect, it } from "vitest";
import {
  caretPosition,
  comparePersian,
  formatIranianMobile,
  formatNumber,
  formatNumberText,
  normalizePersianText,
  numberToPlainText,
  numberToWords,
  parseIranianMobile,
  parseNumber,
  readFormattedEdit,
  readRefusedNumber,
  rialToToman,
  toLatinDigits,
  toPersianDigits,
  toSearchKey,
  tomanToRial,
  tomanToWords,
} from "../lib/persian";

describe("digits", () => {
  it("converts Persian and Arabic digits to Latin", () => {
    expect(toLatinDigits("۰۱۲۳۴۵۶۷۸۹ ٠١٢٣٤٥٦٧٨٩ 012")).toBe("0123456789 0123456789 012");
  });
  it("converts Latin and Arabic digits to Persian", () => {
    expect(toPersianDigits("٤2۷")).toBe("۴۲۷");
  });
});

describe("numbers", () => {
  it.each([
    ["۱٬۲۵۰٬۰۰۰", 1250000],
    ["1,250,000", 1250000],
    ["٣٫١٤", 3.14],
    ["3.14", 3.14],
    ["-۱۲٫۵", -12.5],
    ["−۱۲", -12],
    ["۱٫", 1],
    ["-0", 0],
  ])("parses %s", (text, value) => expect(Object.is(parseNumber(text), value)).toBe(true));

  it.each(["", "-", "٫", "1.2.3", "12a", "--1"])("rejects %j", (text) => expect(parseNumber(text)).toBeNull());

  it("formats with Persian separators", () => {
    expect(formatNumber(-1234567.5)).toBe("-۱٬۲۳۴٬۵۶۷٫۵");
    expect(formatNumber(1234567.5, { locale: "en" })).toBe("1,234,567.5");
    expect(formatNumber(1234, { grouping: false })).toBe("۱۲۳۴");
  });
  it("keeps unfinished states", () => {
    expect(formatNumberText("-")).toBe("-");
    expect(formatNumberText("1.")).toBe("۱٫");
    expect(formatNumberText("1.50")).toBe("۱٫۵۰");
  });
  it("never uses exponents", () => {
    expect(numberToPlainText(1e-7)).toBe("0.0000001");
    expect(numberToPlainText(-1.5e21)).toBe("-1500000000000000000000");
  });
});

describe("text", () => {
  it("normalizes Arabic letters", () => expect(normalizePersianText("علي كريمي")).toBe("علی کریمی"));
  it("matches across variants in search", () => {
    expect(toSearchKey("علي")).toBe(toSearchKey("علی"));
    expect(toSearchKey("کتاب‌ها")).toBe(toSearchKey("کتابها"));
    expect(toSearchKey("آرش")).toBe("ارش");
    expect(toSearchKey("۱٬۲۵۰")).toBe("1250");
  });
  it("sorts by the Persian alphabet", () => {
    expect(["یاسر", "پارسا", "گیتی", "بهار", "چمن", "كاوه", "ژاله"].sort(comparePersian)).toEqual([
      "بهار", "پارسا", "چمن", "ژاله", "كاوه", "گیتی", "یاسر",
    ]);
    expect(["ردیف ۱۰", "ردیف ۲"].sort(comparePersian)).toEqual(["ردیف ۲", "ردیف ۱۰"]);
  });
});

describe("mobile", () => {
  it.each([
    "09121234567", "9121234567", "+989121234567", "00989121234567", "989121234567",
    "+98 912 123 4567", "۰۹۱۲-۱۲۳-۴۵۶۷", "٠٩١٢ ١٢٣ ٤٥٦٧", "+98 (0) 912 123 4567", "\u200e+98 912 123 4567\u200f",
  ])("reads %s", (text) => {
    expect(parseIranianMobile(text)).toEqual({
      partial: "09121234567", e164: "+989121234567", isValid: true, isPossible: true,
    });
  });
  it.each(["", "0", "09", "0912", "9", "+", "+98", "0098", "00", "+980"])("treats %j as unfinished", (text) => {
    expect(parseIranianMobile(text)).toMatchObject({ e164: null, isValid: false, isPossible: true });
  });
  it.each(["02188776655", "0812", "091212345678", "+1 202 555 0100"])("rejects %s", (text) => {
    expect(parseIranianMobile(text)).toMatchObject({ e164: null, isPossible: false });
  });
  it("gives the same result however the prefix is typed", () => {
    for (const source of ["+989121234567", "00989121234567", "09121234567", "9121234567"]) {
      let shown = "";
      for (const char of source) shown = formatIranianMobile(shown + char, "en");
      expect(shown).toBe("0912 123 4567");
    }
  });
  it("formats for display", () => expect(formatIranianMobile("+989121234567")).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷"));
});

describe("money", () => {
  it("converts units", () => {
    expect(tomanToRial(125000)).toBe(1250000);
    expect(rialToToman(1250000)).toBe(125000);
    expect(() => tomanToRial(Number.MAX_SAFE_INTEGER)).toThrow(RangeError);
    expect(() => tomanToRial(1.5)).toThrow(RangeError);
  });
  it("writes amounts in words", () => {
    expect(tomanToWords(1250000)).toBe("یک میلیون و دویست و پنجاه هزار تومان");
    expect(numberToWords(0)).toBe("صفر");
    expect(numberToWords(-1019)).toBe("منفی یک هزار و نوزده");
    expect(numberToWords(1000000001)).toBe("یک میلیارد و یک");
    expect(tomanToWords(1250021, "en")).toBe("one million two hundred fifty thousand twenty-one toman");
    expect(numberToWords(Number.MAX_SAFE_INTEGER)).toMatch(/^نه کوادریلیون و هفت تریلیون/);
  });
});

function edit(previous: string, start: number, end: number, insert: string, inputType: string) {
  const next = previous.slice(0, start) + insert + previous.slice(end);
  const result = readFormattedEdit(previous, next, start + insert.length, inputType);
  const formatted = formatNumberText(toLatinDigits(result.text).replace(/٬/g, ""));
  const caret = caretPosition(formatted, result.afterCaret);
  return `${formatted.slice(0, caret)}|${formatted.slice(caret)}`;
}

describe("refused numbers", () => {
  it("keeps the signs as typed and ignores other text", () => {
    expect(readRefusedNumber("۱۲۵۰/۷۵")).toBe("1250/75");
    expect(readRefusedNumber("۱۲۵۰،۷۵")).toBe("1250،75");
    expect(readRefusedNumber("-۵٫۲")).toBe("-5٫2");
    expect(readRefusedNumber("1250")).toBeNull();
    expect(readRefusedNumber("12 ریال")).toBeNull();
  });
  it("reads a slash as the decimal sign", () => {
    expect(parseNumber("۱۲/۵")).toBe(12.5);
    expect(parseNumber("1405/10/06")).toBeNull();
  });
});

describe("caret", () => {
  const amount = "۱٬۲۵۰٬۰۰۰";
  it("stays after a digit inserted in the middle", () => {
    expect(edit(amount, 3, 3, "9", "insertText")).toBe("۱۲٬۹|۵۰٬۰۰۰");
  });
  it("stays put when deleting in the middle", () => {
    expect(edit(amount, 2, 3, "", "deleteContentBackward")).toBe("۱|۵۰٬۰۰۰");
  });
  it("backspace on a separator removes the digit before it", () => {
    expect(edit(amount, 5, 6, "", "deleteContentBackward")).toBe("۱۲۵|٬۰۰۰");
  });
  it("delete on a separator removes the digit after it", () => {
    expect(edit(amount, 1, 2, "", "deleteContentForward")).toBe("۱|۵۰٬۰۰۰");
  });
  it("replaces a selection", () => {
    expect(edit(amount, 0, 5, "7", "insertText")).toBe("۷|٬۰۰۰");
  });
});
