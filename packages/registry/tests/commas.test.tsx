import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PersianNumberInput } from "@/components/persian-number-input/persian-number-input";
import { TomanInput } from "@/components/toman-input/toman-input";
import type { PersianLocale } from "@/lib/persian";

const field = () => document.querySelector<HTMLInputElement>("input:not([type=hidden])")!;
const hidden = () => document.querySelector<HTMLInputElement>("input[type=hidden]")!.value;
const alert = () => screen.queryByRole("alert");

async function paste(text: string) {
  await userEvent.click(field());
  await userEvent.paste(text);
}

function renderInForm(input: React.ReactNode) {
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      {input}
      <button data-submit="">submit</button>
    </form>,
  );
  return { onSubmit, submit: () => userEvent.click(document.querySelector("[data-submit]")!) };
}

const inputs = [
  ["PersianNumberInput", PersianNumberInput],
  ["TomanInput", TomanInput],
] as const;

describe("typed commas in PersianNumberInput", () => {
  it.each<[PersianLocale, string, string, string]>([
    ["fa", ",", "۱۲٫", "۱۲٫۵"],
    ["fa", "،", "۱۲٫", "۱۲٫۵"],
    ["en", ",", "12.", "12.5"],
    ["en", "،", "12.", "12.5"],
  ])("in %s reads %s as the decimal sign at once", async (locale, comma, unfinished, finished) => {
    render(<PersianNumberInput name="n" locale={locale} />);
    await userEvent.type(field(), `12${comma}`);
    expect(field().value).toBe(unfinished);
    await userEvent.type(field(), "5");
    expect(field().value).toBe(finished);
    expect(hidden()).toBe("12.5");
  });

  it.each<[PersianLocale, string]>([
    ["fa", "۱٬۲۵۰٫۷۵"],
    ["en", "1,250.75"],
  ])("in %s keeps automatic grouping before a typed comma", async (locale, shown) => {
    render(<PersianNumberInput name="n" locale={locale} />);
    await userEvent.type(field(), "1250,75");
    expect(field().value).toBe(shown);
    expect(hidden()).toBe("1250.75");
  });

  it("puts the decimal sign at the caret", async () => {
    render(<PersianNumberInput name="n" locale="en" defaultValue={1250} />);
    await userEvent.type(field(), ",", { initialSelectionStart: 4, initialSelectionEnd: 4 });
    expect(field().value).toBe("125.0");
    expect(field().selectionStart).toBe(4);
  });

  it("still reads a typed comma as decimal after pasting identical text", async () => {
    render(<PersianNumberInput name="n" locale="en" defaultValue={12} />);
    await userEvent.click(field());
    field().select();
    await userEvent.paste("12");
    await userEvent.type(field(), ",5");
    expect(field().value).toBe("12.5");
  });

  it("refuses a second decimal sign", async () => {
    render(<PersianNumberInput name="n" locale="en" />);
    await userEvent.type(field(), "1,2,5");
    expect(field().value).toBe("1.2.5");
    expect(hidden()).toBe("");
    expect(alert()).toBeTruthy();
  });

  it("reads typed commas as grouping when decimals are not allowed", async () => {
    render(<PersianNumberInput name="n" maxDecimals={0} />);
    await userEvent.type(field(), "1,250,000");
    expect(hidden()).toBe("1250000");
    cleanup();
    render(<PersianNumberInput name="n" maxDecimals={0} />);
    await userEvent.type(field(), "12,5");
    expect(hidden()).toBe("");
    await userEvent.tab();
    expect(alert()).toBeTruthy();
  });
});

describe.each(inputs)("pasted commas in %s", (_name, Input) => {
  it.each([
    ["1,250,000", "1250000"],
    ["۱٬۲۵۰٬۰۰۰", "1250000"],
    ["۱،۲۵۰", "1250"],
    ["12,500", "12500"],
  ])("reads %s as grouping", async (text, value) => {
    for (const locale of ["fa", "en"] as const) {
      render(<Input name="n" locale={locale} />);
      await paste(text);
      expect(hidden()).toBe(value);
      expect(alert()).toBeNull();
      cleanup();
    }
  });

  it.each([
    ["1250,75", "1250,75"],
    ["12,5", "12,5"],
    ["1,25", "1,25"],
    ["1,2505", "1,2505"],
    ["1,,250", "1,,250"],
    ["1.250,75", "1.250,75"],
    ["۱۲۵۰،۷۵", "1250،75"],
  ])("keeps %s visible, emits null and blocks submission", async (text, shown) => {
    const onValueChange = vi.fn();
    const { onSubmit, submit } = renderInForm(
      <Input name="n" locale="en" defaultValue={1250} onValueChange={onValueChange} />,
    );
    await userEvent.click(field());
    field().select();
    await userEvent.paste(text);
    expect(field().value).toBe(shown);
    expect(hidden()).toBe("");
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(alert()).toBeTruthy();
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("recovers when the comma is deleted", async () => {
    render(<Input name="n" locale="en" />);
    await paste("1250,75");
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(field().value).toBe("1,250");
    expect(hidden()).toBe("1250");
    expect(alert()).toBeNull();
  });

  it("deletes a refused comma itself, not the digit beside it", async () => {
    render(<Input name="n" locale="en" />);
    await paste("1250,75");
    await userEvent.type(field(), "{Backspace}", { initialSelectionStart: 5, initialSelectionEnd: 5 });
    expect(field().value).toBe("125,075");
  });
});

describe("typed commas in TomanInput", () => {
  it.each<[PersianLocale, string]>([
    ["fa", "1,250,000"],
    ["fa", "۱،۲۵۰،۰۰۰"],
    ["fa", "۱٬۲۵۰٬۰۰۰"],
    ["en", "1,250,000"],
  ])("in %s accepts %s", async (locale, text) => {
    const { onSubmit, submit } = renderInForm(<TomanInput name="n" locale={locale} />);
    for (const char of text) {
      await userEvent.type(field(), char);
      expect(alert()).toBeNull();
    }
    expect(field().value).toBe(locale === "fa" ? "۱٬۲۵۰٬۰۰۰" : "1,250,000");
    expect(hidden()).toBe("1250000");
    await submit();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it.each<[PersianLocale, string]>([
    ["fa", "۱٬۲۵۰,۷۵"],
    ["en", "1,250,75"],
  ])("in %s never turns 1250,75 into 125075", async (locale, shown) => {
    const onValueChange = vi.fn();
    const { onSubmit, submit } = renderInForm(<TomanInput name="n" locale={locale} onValueChange={onValueChange} />);
    await userEvent.type(field(), "1250,75");
    expect(field().value).toBe(shown);
    expect(hidden()).toBe("");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(onValueChange).not.toHaveBeenCalledWith(125075);
    expect(field().validity.valid).toBe(false);
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(alert()).toBeTruthy();
  });

  it("works when controlled", async () => {
    function Controlled() {
      const [value, setValue] = useState<number | null>(null);
      return <TomanInput name="n" value={value} onValueChange={setValue} />;
    }
    render(<Controlled />);
    await userEvent.type(field(), "1,250,000");
    expect(hidden()).toBe("1250000");
  });

  it("waits until blur to report an unfinished group", async () => {
    render(<TomanInput name="n" />);
    await userEvent.type(field(), "12,5");
    expect(alert()).toBeNull();
    await userEvent.tab();
    expect(alert()).toBeTruthy();
    expect(hidden()).toBe("");
  });

  it("ignores a comma typed beside an automatic one", async () => {
    render(<TomanInput name="n" locale="en" defaultValue={1250} />);
    await userEvent.type(field(), ",", { initialSelectionStart: 1, initialSelectionEnd: 1 });
    expect(field().value).toBe("1,250");
    expect(hidden()).toBe("1250");
  });
});

describe.each(inputs)("automatic separators in %s", (_name, Input) => {
  it.each<[string, string, number, string, number]>([
    ["9", "after a separator", 2, "19,250,000", 2],
    ["9", "before a separator", 1, "19,250,000", 2],
    ["{Backspace}", "after a separator", 2, "250,000", 0],
    ["{Delete}", "before a separator", 1, "150,000", 1],
    ["{Backspace}", "after the second separator", 6, "125,000", 3],
  ])("handles %s %s", async (key, _where, position, shown, caret) => {
    render(<Input name="n" locale="en" defaultValue={1250000} />);
    await userEvent.type(field(), key, { initialSelectionStart: position, initialSelectionEnd: position });
    expect(field().value).toBe(shown);
    expect(field().selectionStart).toBe(caret);
    expect(alert()).toBeNull();
  });
});
