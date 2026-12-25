# Ravan UI

RTL-first React components for Persian and English interfaces. Built on Radix and Tailwind CSS, and copied into your project as source you own.

> Early development (v0.1). Requires Tailwind CSS 3.4.

## Install

```bash
npx @ravan-ui/cli init
npx @ravan-ui/cli add button dialog
```

## Why Ravan

- **RTL by design:** components use logical CSS properties, checked in CI.
- **You own the code:** the CLI copies component source into your project.
- **Accessible base:** interactive components build on Radix primitives where one exists.
- **Persian visual identity:** navy, teal, cyan and camel tokens inspired by Persian tilework, in light and dark.
- **Readable by AI tools:** each component ships metadata for props, usage and accessibility.

## Components

Button, Card, Dialog, Input, Select, Sidebar, Tabs, Toast, Tooltip.

## Run it locally

Requires Node.js 20.9+ and pnpm.

```bash
git clone https://github.com/rambodalemi/ravan-ui.git
cd ravan-ui
pnpm install
pnpm dev
```

## Roadmap

- [ ] Publish the CLI and tokens to npm
- [ ] Public docs site
- [ ] Jalali date picker
- [ ] Toman and Persian number inputs
- [ ] Iranian phone input
- [ ] OTP input
- [ ] RTL data table

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) first, then run:

```bash
pnpm run check:rtl
pnpm run typecheck
pnpm run lint
```

## License

[MIT](./LICENSE)
