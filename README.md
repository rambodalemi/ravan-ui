<div dir="rtl" lang="fa">

# Ravan UI

کامپوننت‌های ری‌اکت که از اول برای فارسی ساخته شده‌اند و انگلیسی را هم خوب پشتیبانی می‌کنند. کد هر کامپوننت با یک دستور در پروژه‌ی شما کپی می‌شود و مال خودتان است. پایه‌ی کار Radix و Tailwind CSS است.

- رقم فارسی، عربی و لاتین در همه‌ی فیلدها پذیرفته می‌شود و سرور همیشه مقدار استاندارد می‌گیرد.
- چیدمان، کلیدهای جهت‌دار و کشیدن انگشت با جهت صفحه هماهنگ‌اند.
- هر کامپوننت یک فایل JSON با ویژگی‌ها، نمونه‌ها و نکته‌های دسترس‌پذیری دارد.

## نصب

پیش‌نیازها: Node.js 18 یا بالاتر، React 18 یا 19، و Tailwind CSS 3.4. نسخه‌ی ۴ Tailwind پشتیبانی نمی‌شود.

</div>

```bash
npx ravan-ui init
npx ravan-ui add direction toman-input
```

<div dir="rtl" lang="fa">

فایل `src/styles/globals.css` را در لایوت اصلی ایمپورت کنید، روی `<html>` مقدار `dir="rtl"` و `lang="fa"` بگذارید و برنامه را یک بار در `DirectionProvider` قرار دهید. فونت Vazirmatn همراه پکیج نیست و باید آن را خودتان بارگذاری کنید.

## نمونه

</div>

```tsx
import { TomanInput } from "@/components/ui/toman-input";

export function PriceField() {
  return (
    <div>
      <label htmlFor="price">مبلغ</label>
      <TomanInput id="price" name="price" min={10000} />
    </div>
  );
}
```

<div dir="rtl" lang="fa">

کاربر `۱٬۲۵۰٬۰۰۰ تومان` می‌بیند و فرم `1250000` می‌فرستد. مبلغ اعشاری مثل `1250.75` با پیام خطا در فیلد می‌ماند و فرم ارسال نمی‌شود.

## کامپوننت‌ها

| گروه | کامپوننت‌ها |
|---|---|
| ویژه‌ی فارسی | `jalali-date-picker` تاریخ شمسی، `toman-input` مبلغ به تومان، `persian-number-input` عدد فارسی، `otp-input` کد یک‌بارمصرف، `iranian-phone-input` شماره موبایل ایران، `data-table` جدول داده |
| پایه | `button` دکمه، `input` فیلد متنی، `select` فهرست انتخاب، `dialog` دیالوگ، `tooltip` توضیح شناور، `card` کارت، `tabs` زبانه‌ها، `toast` اعلان گذرا، `sidebar` نوار کناری، `direction` جهت صفحه |

## مشارکت

پیش از ارسال تغییر، [CONTRIBUTING.md](./CONTRIBUTING.md) را بخوانید.

## مجوز

[MIT](./LICENSE)

</div>

---

# Ravan UI (English)

React components designed for Persian first, with full support for English. One command copies the source of each component into your project, and you own it. Built on Radix and Tailwind CSS.

- Every field accepts Persian, Arabic and Latin digits, and your server always receives a standard value.
- Layout, arrow keys and swipes follow the page direction.
- Every component has a JSON file with its props, examples and accessibility notes.

## Install

Requires Node.js 18 or later, React 18 or 19, and Tailwind CSS 3.4. Tailwind CSS 4 is not supported.

```bash
npx ravan-ui init
npx ravan-ui add direction toman-input
```

Import `src/styles/globals.css` in your root layout, set `dir` and `lang` on `<html>`, and wrap the app in `DirectionProvider` once. For English, pass `dir="ltr"` to it and `locale="en"` to the components. The Vazirmatn font is not included, so load it yourself.

## Example

```tsx
import { TomanInput } from "@/components/ui/toman-input";

export function PriceField() {
  return (
    <div>
      <label htmlFor="price">Price</label>
      <TomanInput id="price" name="price" locale="en" min={10000} />
    </div>
  );
}
```

People see `1,250,000 toman` and the form submits `1250000`. An amount with a fraction, such as `1250.75`, stays in the field with an error and the form is not submitted.

## Components

| Group | Components |
|---|---|
| Persian | `jalali-date-picker`, `toman-input`, `persian-number-input`, `otp-input`, `iranian-phone-input`, `data-table` |
| Base | `button`, `input`, `select`, `dialog`, `tooltip`, `card`, `tabs`, `toast`, `sidebar`, `direction` |

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before you open a pull request.

## License

[MIT](./LICENSE)
