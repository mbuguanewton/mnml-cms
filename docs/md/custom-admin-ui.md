---
title: "Custom admin UI"
description: "Use your own components (shadcn and others) in the admin with the ui option, uiProvider and the token bridge."
summary: "Use your own components, like shadcn, in the admin."
url: https://mnml-cms.vercel.app/custom-admin-ui
---

# Custom admin UI

Slots you leave out stay built-in.

Slots: `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `DatePicker`, `Tooltip`, `Menu`, `Markdown`, `ThemeToggle`.

## Set up

Map your components to slots in a `'use client'` file:

```tsx filename="src/mnml/ui.tsx"
'use client';
import { uiProvider, type UiSlotProps } from '@n3wtou/mnml-cms/admin';
import { Switch } from '@/components/ui/switch';

function AdminSwitch({ id, checked, onChange, disabled }: UiSlotProps['Switch']) {
  return <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />;
}

export const AdminUi = uiProvider({ Switch: AdminSwitch });
```

```tsx filename="src/mnml/index.tsx"
export const cms = createCms(config, { /* … */ ui: AdminUi });
```

More slots: [`ui.tsx` in the example](https://github.com/mbuguanewton/mnml-cms/blob/main/example/src/mnml/ui.tsx).

## Slot rules

Props are typed: `UiSlotProps['Select']`, `UiSlotProps['Button']`…

- Put `id` and `aria-*` on the focusable element. Set `aria-invalid` when `invalid`.
- `onChange` gets the value, not the event.
- `Select`: `value` is `null` when empty. `clearable` adds an empty choice. Show a stored value that isn't an option.
- `DatePicker`: value is `YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm` with `time`. Or `null`.

## Another Markdown renderer

The `Markdown` slot shows the [assistant](https://mnml-cms.vercel.app/assistant.md)'s replies and gets `text`. Use it for tables or code highlighting, e.g. with `react-markdown`. Keep raw HTML off and check link schemes: the text comes from a model.

## Your own theme toggle

The admin has Light / Dark / System. It puts `.dark` on `<html>`, so add `suppressHydrationWarning` to `<html>`.

If your site sets `.dark` itself (`next-themes`), pass `theme: false` to `createCms` and fill the `ThemeToggle` slot:

```tsx filename="src/mnml/ui.tsx"
function SiteThemeToggle({ className, labelClassName }: UiSlotProps['ThemeToggle']) {
  const { resolvedTheme, setTheme } = useTheme(); // from next-themes
  return (
    <button type="button" className={className} onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
      <span className={labelClassName}>Theme</span>
    </button>
  );
}
```

## Colours

On admin pages, shadcn variables use the admin's `--mnml-*` colours. Your site keeps its own theme.

- `--background` → `--mnml-bg`, `--foreground` → `--mnml-text`, `--primary` → `--mnml-primary`, `--border` → `--mnml-line`, `--destructive` → `--mnml-danger`, and so on.
- Needs Tailwind v4 shadcn. v3 (HSL channels) doesn't fit.

## Popovers in dialogs

A popover portalled to `<body>` sits under the admin's dialogs. Portal into `useAdminPortal()`:

```tsx filename="src/components/ui/select.tsx"
import { useAdminPortal } from '@n3wtou/mnml-cms/admin';

<SelectPrimitive.Portal container={useAdminPortal()}>…</SelectPrimitive.Portal>
```

Same for Tooltip, Popover and DropdownMenu.
