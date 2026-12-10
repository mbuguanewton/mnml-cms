---
title: "Custom admin UI"
description: "Use your own components (shadcn and others) in the admin with the ui option, uiProvider and the token bridge."
url: https://mnml-cms.vercel.app/custom-admin-ui
---

# Custom admin UI

Swap the admin's controls for your own, e.g. your shadcn Select. Slots you leave out keep the built-in ones.

Slots: `Button`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `DatePicker`, `Tooltip`, `Menu`, `Markdown` (how the [assistant](https://mnml-cms.vercel.app/assistant.md)'s replies are shown), `ThemeToggle` ([below](#your-own-theme-toggle)). Toasts stay built-in.

## Set up

A `'use client'` file maps your components to the slots:

```tsx filename="src/mnml/ui.tsx"
'use client';
import { uiProvider, type UiSlotProps } from '@n3wtou/mnml-cms/admin';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const NONE = '__none__'; // Radix items can't use '' as a value

function AdminSelect({ id, value, onChange, options, placeholder = '—', clearable, disabled, invalid, className, ...aria }: UiSlotProps['Select']) {
  const label = value === null ? placeholder : (options.find((o) => o.value === value)?.label ?? `${value} (unavailable)`);
  return (
    <Select value={value ?? (clearable ? NONE : '')} onValueChange={(v) => onChange(v === NONE ? null : v)} disabled={disabled}>
      <SelectTrigger id={id} aria-invalid={invalid || undefined} className={className} {...aria}>
        <SelectValue placeholder={placeholder}>{label}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {clearable && <SelectItem value={NONE}>{placeholder}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export const AdminUi = uiProvider({ Select: AdminSelect });
```

Pass it to `createCms`:

```tsx filename="src/mnml/index.tsx"
import { AdminUi } from './ui';

export const cms = createCms(config, { /* … */ ui: AdminUi });
```

Custom admin `pages` that import `Select`, `Button`… from `@n3wtou/mnml-cms/admin` get your components too.

## What a slot gets

Props per slot: `UiSlotProps['Select']`, `UiSlotProps['Button']`, … (also `SelectProps`, `ButtonSlotProps`, …).

- Put `id` and the `aria-*` props on the focusable element. The field's `<label htmlFor>` names it through `id`.
- `invalid`: set `aria-invalid`.
- `onChange` gets the value, not the event.
- `Select`: `value` is `null` when empty. `clearable` adds an empty choice. Show a stored value that isn't an option.
- `Button`: also any `<button>` attribute (`className`, `aria-label`, `form`…). Variants `default`, `secondary`, `outline`, `ghost`, `danger`, `destructive`. Sizes `default`, `sm`, `icon`, `icon-sm`, `icon-xs`.
- `DatePicker`: `value` is `YYYY-MM-DD` or `null`. With `time`, `YYYY-MM-DDTHH:mm` in local time (the admin converts to and from UTC). Return the same shape from `onChange`.
- `DatePicker` `timeInCalendar`: the admin's datetime fields set it; one box with the time picked in the calendar. Your picker may ignore it. The admin's hour and minute lists are its own `Select`s, so your `Select` slot applies to them; portal its popover with `useAdminPortal()` so it sits above the calendar.
- `Tooltip`: `content`, `side`, one focusable child.
- `Menu`: `label`, `items` (`{ id, label, icon, checked, disabled, danger, keepOpen, onSelect }`; `keepOpen` leaves the menu open after the item runs, for on/off items), `trigger`, `className`.
- `Markdown`: `text`, the assistant's reply as Markdown. It is rendered again as the reply streams in, so it can end mid-sentence or inside an open `**`. The built-in renderer builds React elements and links only `http(s)`, `mailto:` and site paths. If you swap in another renderer, keep raw HTML off and check link schemes: the text comes from a model.
- Your slot can wrap the admin's own component (e.g. `Select` from `@n3wtou/mnml-cms/admin` plus a class). It gets the built-in, not itself.

## Another Markdown renderer

The assistant shows replies with a small built-in renderer (headings, lists, quotes, code, bold, italic, links). For tables or syntax highlighting, give the `Markdown` slot a library. This one uses `react-markdown`, which does not render raw HTML and drops unsafe link schemes:

```tsx filename="src/mnml/ui.tsx"
'use client';

import ReactMarkdown from 'react-markdown';
import { uiProvider, type UiSlotProps } from '@n3wtou/mnml-cms/admin';

function AdminMarkdown({ text }: UiSlotProps['Markdown']) {
  return (
    <div className="flex flex-col gap-2 break-words">
      <ReactMarkdown
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {children}
            </a>
          ),
          // The admin's Tailwind reset removes list markers and spacing, so put them back.
          ul: ({ children }) => <ul className="flex list-disc flex-col gap-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="flex list-decimal flex-col gap-1 pl-5">{children}</ol>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

export const AdminUi = uiProvider({ Markdown: AdminMarkdown });
```

This is the example app's slot (`example/src/mnml/ui.tsx`), which also styles code.

## Your own theme toggle

The admin has a Light / Dark / System toggle at the foot of the sidebar. It puts `.dark` on `<html>`, so add `suppressHydrationWarning` to your `<html>`.

If your site already sets `.dark` itself (`next-themes`, for example), turn the built-in theme off with `theme: false` in `createCms`, and give the `ThemeToggle` slot your own button:

```tsx filename="src/mnml/ui.tsx"
'use client';

import { uiProvider, type UiSlotProps } from '@n3wtou/mnml-cms/admin';
import { useTheme } from 'next-themes';

function SiteThemeToggle({ className, labelClassName }: UiSlotProps['ThemeToggle']) {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === 'dark';
  return (
    <button type="button" aria-label="Toggle theme" className={className} onClick={() => setTheme(dark ? 'light' : 'dark')}>
      {dark ? '☾' : '☀'} <span className={labelClassName}>Theme</span>
    </button>
  );
}

export const AdminUi = uiProvider({ ThemeToggle: SiteThemeToggle });
```

`className` and `labelClassName` make it look like the sidebar's other rows. The slot also gets `compact` (the sidebar is collapsed to icons, so stack or shrink a wider control with `md:` classes), `theme`, `resolved` and `setTheme`, to restyle the built-in theme's button without `theme: false`. Custom admin pages can use `useTheme()` and `<ThemeToggle />`.

## Colours: the token bridge

On admin pages, shadcn's variables point at the admin's tokens. Your components look like the admin there; the rest of your site keeps its theme.

| shadcn | admin |
| --- | --- |
| `--background`, `--card`, `--popover` | `--mnml-bg` |
| `--foreground`, `--card-foreground`, `--popover-foreground`, `--accent-foreground` | `--mnml-text` |
| `--primary` / `--primary-foreground` | `--mnml-primary` / `--mnml-on-primary` |
| `--secondary` / `--secondary-foreground` | `--mnml-accent` / `--mnml-on-accent` |
| `--muted`, `--accent` | `--mnml-surface` |
| `--muted-foreground` | `--mnml-text-mute` |
| `--destructive` | `--mnml-danger` |
| `--border`, `--input` | `--mnml-line` |
| `--ring` | `--mnml-primary` |
| `--radius` | `6px` |

- Set on `:root:has(.mnml-admin)`: only pages showing the admin. Beats your `:root` and `.dark` values.
- Dark mode follows the admin's.
- Tailwind v4 shadcn (colour values). Tailwind v3 shadcn (`--primary: 222 47% 11%`, HSL channels) doesn't fit.
- Components that use other variable names keep your theme.

## Popovers in dialogs

The admin opens node forms and confirms in modal `<dialog>`s. A popover portalled to `<body>` sits under them and can't be clicked. Portal into `useAdminPortal()` instead: an element inside the open dialog, `undefined` elsewhere.

```tsx filename="src/components/ui/select.tsx"
import { useAdminPortal } from '@n3wtou/mnml-cms/admin';

export function SelectContent({ children, ...props }) {
  return (
    <SelectPrimitive.Portal container={useAdminPortal()}>
      <SelectPrimitive.Content {...props}>…</SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}
```

Same for Tooltip, Popover and DropdownMenu portals.
