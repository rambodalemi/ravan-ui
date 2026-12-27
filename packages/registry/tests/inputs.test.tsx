import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Controller, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { IranianPhoneInput } from "@/components/iranian-phone-input/iranian-phone-input";
import { extractOtp, OtpInput } from "@/components/otp-input/otp-input";
import {
  PersianNumberInput,
  readNumberText,
  stepValue,
} from "@/components/persian-number-input/persian-number-input";
import { readTomanText, TomanInput } from "@/components/toman-input/toman-input";
import { toLatinDigits } from "@/lib/persian";

const box = () => screen.getByRole<HTMLInputElement>("textbox");
const spin = () => screen.getByRole<HTMLInputElement>("spinbutton");
const hidden = (name: string) => document.querySelector<HTMLInputElement>(`input[type=hidden][name="${name}"]`)!.value;

describe("TomanInput", () => {
  it.each(["1250000", "۱۲۵۰۰۰۰", "١٢٥٠٠٠٠"])("groups %s and submits Latin digits", async (typed) => {
    const onValueChange = vi.fn();
    render(<TomanInput name="price" aria-label="مبلغ" onValueChange={onValueChange} />);
    await userEvent.type(box(), typed);
    expect(box().value).toBe("۱٬۲۵۰٬۰۰۰");
    expect(hidden("price")).toBe("1250000");
    expect(onValueChange).toHaveBeenLastCalledWith(1250000);
    expect(screen.getByText("یک میلیون و دویست و پنجاه هزار تومان")).toBeTruthy();
  });

  it("keeps the caret after a digit inserted in the middle", async () => {
    render(<TomanInput defaultValue={1250000} />);
    await userEvent.type(box(), "9", { initialSelectionStart: 3, initialSelectionEnd: 3 });
    expect(box().value).toBe("۱۲٬۹۵۰٬۰۰۰");
    expect(box().selectionStart).toBe(4);
  });

  it("keeps empty apart from zero", async () => {
    const onValueChange = vi.fn();
    render(<TomanInput name="price" defaultValue={5} onValueChange={onValueChange} />);
    await userEvent.type(box(), "{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(hidden("price")).toBe("");
    await userEvent.type(box(), "0");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("refuses rial, fractions and unsafe amounts", () => {
    expect(readTomanText("۱۲۰۰۰ تومان")).toEqual({ digits: "12000" });
    expect(readTomanText("12000 ریال")).toEqual({ problem: "invalid" });
    expect(readTomanText("1250.75")).toEqual({ problem: "invalid" });
    expect(readTomanText("9007199254740991")).toEqual({ digits: "9007199254740991" });
    expect(readTomanText("9007199254740992")).toEqual({ problem: "tooLarge" });
  });

  it("explains a refused paste and leaves the value alone", async () => {
    render(<TomanInput name="price" defaultValue={7000} />);
    await userEvent.click(box());
    await userEvent.paste("12000 ریال");
    expect(hidden("price")).toBe("7000");
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("checks min only after blur", async () => {
    render(<TomanInput min={10000} />);
    await userEvent.type(box(), "500");
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.tab();
    expect(screen.getByRole("alert").textContent).toContain("۱۰٬۰۰۰");
    expect(box().getAttribute("aria-invalid")).toBe("true");
  });

  it("returns to the default on form reset", async () => {
    render(
      <form>
        <TomanInput name="price" defaultValue={7000} />
        <button type="reset">reset</button>
      </form>,
    );
    await userEvent.type(box(), "5");
    expect(hidden("price")).toBe("70005");
    await userEvent.click(screen.getByRole("button"));
    expect(hidden("price")).toBe("7000");
    expect(box().value).toBe("۷٬۰۰۰");
  });
});

describe("TomanInput refused amounts", () => {
  const cases = [
    ["1250.75", "۱۲۵۰.۷۵"],
    ["1250/75", "۱۲۵۰/۷۵"],
    ["۱۲۵۰٫۷۵", "۱۲۵۰٫۷۵"],
  ];

  async function expectRefused(shown: string, onValueChange: ReturnType<typeof vi.fn>, onSubmit: ReturnType<typeof vi.fn>) {
    expect(box().value).toBe(shown);
    expect(hidden("price")).toBe("");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(onValueChange).not.toHaveBeenCalledWith(125075);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(box().getAttribute("aria-invalid")).toBe("true");
    await userEvent.click(screen.getByRole("button"));
    expect(box().validity.valid).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box().value).toBe(shown);
  }

  function renderForm() {
    const onValueChange = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <TomanInput name="price" defaultValue={7} onValueChange={onValueChange} />
        <button>submit</button>
      </form>,
    );
    return { onValueChange, onSubmit };
  }

  it.each(cases)("keeps typed %s visible and blocks submission", async (text, shown) => {
    const { onValueChange, onSubmit } = renderForm();
    await userEvent.clear(box());
    await userEvent.type(box(), text);
    await expectRefused(shown, onValueChange, onSubmit);
  });

  it.each(cases)("keeps pasted %s visible and blocks submission", async (text, shown) => {
    const { onValueChange, onSubmit } = renderForm();
    await userEvent.clear(box());
    await userEvent.paste(text);
    await expectRefused(shown, onValueChange, onSubmit);
  });

  it("recovers once the fraction is removed", async () => {
    const { onValueChange, onSubmit } = renderForm();
    await userEvent.clear(box());
    await userEvent.type(box(), "1250.75{Backspace}{Backspace}{Backspace}");
    expect(box().value).toBe("۱٬۲۵۰");
    expect(onValueChange).toHaveBeenLastCalledWith(1250);
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.click(screen.getByRole("button"));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("does not turn a negative amount into a positive one", async () => {
    const { onValueChange } = renderForm();
    await userEvent.clear(box());
    await userEvent.type(box(), "-500");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(box().value).toBe("-۵۰۰");
  });

  it("clears the refused text on reset and works when controlled", async () => {
    function Controlled() {
      const [value, setValue] = useState<number | null>(7);
      return (
        <form onReset={() => setValue(7)}>
          <TomanInput name="price" value={value} onValueChange={setValue} />
          <button type="reset">reset</button>
        </form>
      );
    }
    render(<Controlled />);
    await userEvent.type(box(), ".5");
    expect(box().value).toBe("۷.۵");
    expect(hidden("price")).toBe("");
    await userEvent.click(screen.getByRole("button"));
    expect(box().value).toBe("۷");
    expect(box().validity.valid).toBe(true);
  });
});

describe("PersianNumberInput separators", () => {
  it.each(["12/5", "12.5", "12٫5", "۱۲/۵"])("reads %s as a decimal", async (text) => {
    for (const enter of [() => userEvent.type(spin(), text), () => userEvent.paste(text)]) {
      const { unmount } = render(<PersianNumberInput name="n" />);
      await userEvent.click(spin());
      await enter();
      expect(hidden("n")).toBe("12.5");
      expect(spin().value).toBe("۱۲٫۵");
      unmount();
    }
  });

  it.each([
    ["12/5", 0, "۱۲/۵"],
    ["12.5", 0, "۱۲.۵"],
    ["1.234", 2, "۱.۲۳۴"],
    ["1405/10/06", Infinity, "۱۴۰۵/۱۰/۰۶"],
  ])("refuses %s with maxDecimals %s without dropping the separator", async (text, maxDecimals, shown) => {
    for (const enter of [() => userEvent.type(spin(), text), () => userEvent.paste(text)]) {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
      const { unmount } = render(
        <form onSubmit={onSubmit}>
          <PersianNumberInput name="n" defaultValue={7} maxDecimals={maxDecimals} onValueChange={onValueChange} />
          <button>submit</button>
        </form>,
      );
      await userEvent.clear(spin());
      await enter();
      expect(hidden("n")).toBe("");
      expect(onValueChange).toHaveBeenLastCalledWith(null);
      expect(screen.getByRole("alert")).toBeTruthy();
      await userEvent.click(screen.getByRole("button"));
      expect(onSubmit).not.toHaveBeenCalled();
      const signsAsDots = (value: string) => toLatinDigits(value).replace(/[٫/]/g, ".");
      expect(signsAsDots(spin().value)).toBe(signsAsDots(shown));
      unmount();
    }
  });

  it("does not turn a negative number into a positive one", async () => {
    render(<PersianNumberInput name="n" min={0} />);
    await userEvent.type(spin(), "-5");
    expect(hidden("n")).toBe("");
    expect(screen.getByRole("alert")).toBeTruthy();
    await userEvent.clear(spin());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(spin().validity.valid).toBe(true);
  });
});

describe("PersianNumberInput", () => {
  it("keeps unfinished text and emits no wrong number", async () => {
    const onValueChange = vi.fn();
    render(<PersianNumberInput onValueChange={onValueChange} />);
    await userEvent.type(spin(), "-");
    expect(spin().value).toBe("-");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.type(spin(), "۱٫");
    expect(spin().value).toBe("-۱٫");
    expect(onValueChange).toHaveBeenLastCalledWith(-1);
    await userEvent.type(spin(), "٥0");
    expect(spin().value).toBe("-۱٫۵۰");
    expect(onValueChange).toHaveBeenLastCalledWith(-1.5);
  });

  it("works when controlled", async () => {
    function Controlled() {
      const [value, setValue] = useState<number | null>(12);
      return <PersianNumberInput value={value} onValueChange={setValue} name="n" />;
    }
    render(<Controlled />);
    await userEvent.type(spin(), ".5");
    expect(spin().value).toBe("۱۲٫۵");
    expect(hidden("n")).toBe("12.5");
  });

  it("steps with arrows inside the limits and ignores the wheel", async () => {
    render(<PersianNumberInput defaultValue={0.1} step={0.2} max={0.4} name="n" />);
    await userEvent.type(spin(), "{ArrowUp}");
    expect(hidden("n")).toBe("0.3");
    await userEvent.type(spin(), "{ArrowUp}");
    expect(hidden("n")).toBe("0.4");
    fireEvent.wheel(spin(), { deltaY: 100 });
    expect(hidden("n")).toBe("0.4");
    expect(spin().getAttribute("aria-valuetext")).toBe("۰٫۴");
  });

  it("offers labelled stepper buttons", async () => {
    render(<PersianNumberInput defaultValue={1} min={1} showSteppers name="n" />);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "کاهش" }).disabled).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "افزایش" }));
    expect(hidden("n")).toBe("2");
  });

  it("refuses text it cannot store exactly", () => {
    const options = { allowNegative: true, maxDecimals: Infinity };
    expect(readNumberText("9007199254740993", options)).toBeNull();
    expect(readNumberText("0.12345678901234567890123", options)).toBeNull();
    expect(readNumberText("1.50", options)).toBe("1.50");
    expect(readNumberText("0.0", options)).toBe("0.0");
    expect(readNumberText("100", options)).toBe("100");
    expect(readNumberText("-0", options)).toBe("-0");
    expect(readNumberText(".5", options)).toBe(".5");
    expect(readNumberText("1.5", { allowNegative: true, maxDecimals: 0 })).toBeNull();
    expect(stepValue(0.1, 0.2)).toBe(0.3);
    expect(stepValue(null, 1, 5)).toBe(5);
  });
});

describe("IranianPhoneInput", () => {
  it.each(["09121234567", "9121234567", "+989121234567", "00989121234567", "۰۹۱۲۱۲۳۴۵۶۷", "٠٩١٢١٢٣٤٥٦٧"])(
    "reads %s typed",
    async (typed) => {
      render(<IranianPhoneInput name="mobile" />);
      await userEvent.type(box(), typed);
      expect(hidden("mobile")).toBe("+989121234567");
      expect(box().value).toBe("۰۹۱۲ ۱۲۳ ۴۵۶۷");
    },
  );

  it("reads a pasted international number", async () => {
    render(<IranianPhoneInput name="mobile" />);
    await userEvent.click(box());
    await userEvent.paste("+98 912 123 4567");
    expect(hidden("mobile")).toBe("+989121234567");
  });

  it("reports partial input and waits for blur before an error", async () => {
    const onValueChange = vi.fn();
    const onPartialChange = vi.fn();
    render(<IranianPhoneInput onValueChange={onValueChange} onPartialChange={onPartialChange} />);
    await userEvent.type(box(), "0912");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onPartialChange).toHaveBeenLastCalledWith({ partial: "0912", e164: null, isValid: false, isPossible: true });
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.tab();
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("ignores an extra typed digit but flags an over-long paste", async () => {
    render(<IranianPhoneInput name="mobile" defaultValue="+989121234567" />);
    await userEvent.type(box(), "8");
    expect(hidden("mobile")).toBe("+989121234567");
    await userEvent.clear(box());
    await userEvent.paste("091212345678");
    expect(hidden("mobile")).toBe("");
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("flags a landline at once", async () => {
    render(<IranianPhoneInput />);
    await userEvent.type(box(), "021");
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});

describe("OtpInput", () => {
  it.each(["123456", "۱۲۳۴۵۶", "١٢٣٤٥٦"])("accepts %s and completes once", async (typed) => {
    const onComplete = vi.fn();
    render(<OtpInput name="otp" onComplete={onComplete} />);
    await userEvent.type(box(), typed);
    expect(box().value).toBe("123456");
    expect(onComplete.mock.calls).toEqual([["123456"]]);
    expect(new FormData(wrapInForm(box())).get("otp")).toBe("123456");
  });

  it("extracts only an unambiguous code", () => {
    expect(extractOtp("کد ورود شما: ۴۸۲۹۱۷\nدیجی‌مارکت", 6)).toBe("482917");
    expect(extractOtp("کد 482917 لغو 11", 6)).toBe("482917");
    expect(extractOtp("482917 یا 111111", 6)).toBeNull();
    expect(extractOtp("482917\n#482917", 6)).toBe("482917");
    expect(extractOtp("تماس 02191001234", 6)).toBeNull();
    expect(extractOtp("482 917", 6)).toBe("482917");
    expect(extractOtp("48291712", 6)).toBeNull();
  });

  it("fills from a pasted message", async () => {
    const onComplete = vi.fn();
    render(<OtpInput onComplete={onComplete} />);
    await userEvent.click(box());
    await userEvent.paste("کد ورود شما: ۴۸۲۹۱۷");
    expect(box().value).toBe("482917");
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("hides the error on the next edit", async () => {
    render(<OtpInput defaultValue="123456" error="کد نادرست است" />);
    expect(screen.getByRole("alert")).toBeTruthy();
    await userEvent.type(box(), "{Backspace}");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box().getAttribute("aria-invalid")).toBeNull();
  });
});

function wrapInForm(input: HTMLInputElement): HTMLFormElement {
  const form = document.createElement("form");
  form.append(input.cloneNode() as HTMLInputElement);
  form.querySelector("input")!.value = input.value;
  return form;
}

it("works with React Hook Form", async () => {
  const onSubmit = vi.fn();
  function Form() {
    const { control, handleSubmit } = useForm({
      defaultValues: { price: null as number | null, count: 1 as number | null, mobile: null as string | null, otp: "" },
    });
    return (
      <form onSubmit={handleSubmit((values) => onSubmit(values))}>
        <Controller
          control={control}
          name="price"
          render={({ field: { onChange, ...field } }) => <TomanInput {...field} aria-label="price" onValueChange={onChange} />}
        />
        <Controller
          control={control}
          name="count"
          render={({ field: { onChange, ...field } }) => <PersianNumberInput {...field} onValueChange={onChange} />}
        />
        <Controller
          control={control}
          name="mobile"
          rules={{ required: true }}
          render={({ field: { onChange, ...field } }) => (
            <IranianPhoneInput {...field} aria-label="mobile" onValueChange={onChange} />
          )}
        />
        <Controller
          control={control}
          name="otp"
          render={({ field: { onChange, ...field } }) => <OtpInput {...field} aria-label="otp" onValueChange={onChange} />}
        />
        <button>send</button>
      </form>
    );
  }
  render(<Form />);
  await userEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("mobile")));
  await userEvent.type(screen.getByLabelText("mobile"), "09121234567");
  await userEvent.type(screen.getByLabelText("price"), "۲۵۰۰۰");
  await userEvent.type(screen.getByLabelText("otp"), "۱۲۳۴۵۶");
  await userEvent.click(screen.getByRole("button"));
  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith({ price: 25000, count: 1, mobile: "+989121234567", otp: "123456" }),
  );
});
