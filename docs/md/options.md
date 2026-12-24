---
title: "Options"
description: "Every option of createCms: storage, auth, media, paths, sidebar, list actions, editor, ui, MCP, revalidate and onChange."
summary: "Every option of `createCms`, and the admin UI components."
url: https://mnml-cms.vercel.app/options
---

# Options

Second argument of `createCms(config, options)`.

| Option | Purpose |
| --- | --- |
| `database` | Drizzle Postgres database, or a function returning one (called on first use) |
| `table` | Table name, with `database`. Default `entries`. |
| `storage` | Your own `EntryStorage` instead of `database` ([Other ORMs](https://mnml-cms.vercel.app/other-orms.md)) |
| `auth` | `{ password, secret }` for the built-in login, or an `AuthAdapter` ([Authentication](https://mnml-cms.vercel.app/authentication.md)) |
| `media` | Image storage ([Image storage](https://mnml-cms.vercel.app/image-storage.md)) |
| `adminPath`, `apiPath` | Default `/admin`, `/api/mnml`. Must match the route files. |
| `theme` | Admin Light / Dark / System. Default on. `false` if your site sets `.dark` ([your own toggle](https://mnml-cms.vercel.app/custom-admin-ui.md#your-own-theme-toggle)) |
| `brand` | Name and logo ([Brand and logo](#brand-and-logo)) |
| `icons` | Sidebar icons per key, e.g. `{ posts: <FileTextIcon /> }` |
| `pages` | Extra admin screens: `{ path, label, group?, icon?, render }`. Build with `@n3wtou/mnml-cms/admin`. |
| `listActions` | Your own buttons on a collection list ([Bulk actions](https://mnml-cms.vercel.app/drafts-and-publishing.md#bulk-actions)) |
| `editor` | Component from `editorProvider()`: extra extensions and buttons ([Extending the editor](https://mnml-cms.vercel.app/editor.md)) |
| `ui` | Component from `uiProvider()`: your own Button, Select… in the admin ([Custom admin UI](https://mnml-cms.vercel.app/custom-admin-ui.md)) |
| `mcp` | MCP server for AI agents ([Agents](https://mnml-cms.vercel.app/agents.md)) |
| `search` | `{ index, route }` ([Search](https://mnml-cms.vercel.app/search.md)) |
| `cache` | Keeps published reads between requests. Off by default, recommended ([Caching](https://mnml-cms.vercel.app/reading-content.md#caching)) |
| `revalidate` | After each save or delete, with `{ type, key, slug, by? }`. `by`: the agent token's name. |
| `ai` | `assistant({ model })`: the admin chat panel ([Assistant](https://mnml-cms.vercel.app/assistant.md)) |
| `actor` | `(request) => { label, id? }`: names the signed-in editor in each entry's [Activity](https://mnml-cms.vercel.app/activity.md). Default: "Admin" |
| `onChange` | After the response (via `after()`) on each save or delete, e.g. to update a search index. Same change as `revalidate`. |

## Brand and logo

`brand` is the name in the sidebar and on the sign-in page. Give it an object to add your logo:

```ts
createCms(config, {
  brand: { name: 'Example', logo: '/logo.svg' },
});
```

`logo` is one of:

- A URL (a file in `public/` or any absolute URL).
- `{ src, dark?, alt?, wordmark? }`. `dark` is for the dark theme. `wordmark: true` hides the name, for a logo that includes it.
- A React element, e.g. an inline SVG.

## In your own code

- `cms.isAdmin()`: checks the session in your routes. Works with the built-in login and adapters.
- `useAdmin()` from `@n3wtou/mnml-cms/admin` opens the admin's dialogs and toasts in custom admin pages:

```ts
const { confirm, alert, toast } = useAdmin();
await confirm({ title: 'Delete?', description: '…', confirmLabel: 'Delete', danger: true }); // true or false
toast({ title: 'Saved', tone: 'success' }); // tone: 'info' | 'success' | 'danger'; duration in ms, 0 = stays
```

To run the work inside the dialog, pass `onConfirm`. The dialog stays open with a spinner (`pendingLabel` is the button text) and closes when it finishes. Return a message to keep it open and show an error:

```ts
await confirm({
  title: 'Delete?',
  confirmLabel: 'Delete',
  pendingLabel: 'Deleting…',
  danger: true,
  onConfirm: async () => {
    const r = await fetch('/api/remove', { method: 'POST' });
    if (!r.ok) return 'Could not delete.';
  },
});
```

## Admin UI components

Build `pages` with the admin's own controls from `@n3wtou/mnml-cms/admin`. To use your own instead, see [Custom admin UI](https://mnml-cms.vercel.app/custom-admin-ui.md). Client components. No extra dependencies. Styled with `--mnml-*`.

| Component | Props |
| --- | --- |
| `Button` | `variant`, `size`, `disabled`, `onClick`, `children` |
| `Input`, `Textarea` | `id`, `value`, `onChange(value)`, `placeholder`, `disabled`, `invalid`. `Input` also `type` (number, date, datetime-local stay native, restyled). |
| `Select` | `id`, `value` (string or null), `onChange(value)`, `options: { value, label }[]`, `placeholder`, `clearable`, `invalid` |
| `Checkbox`, `Switch` | `id`, `checked`, `onChange(checked)`, `disabled`, `label` |
| `DatePicker` | `id`, `value` (`YYYY-MM-DD` or null), `onChange(value)`, `time` (adds a time box; value `YYYY-MM-DDTHH:mm`), `timeInCalendar` (with `time`: one box, time row in the calendar), `invalid` |
| `Tooltip` | `content`, `side`, one focusable child. Shows on hover and keyboard focus. |
| `Menu` | `label`, `items: { id, label, icon, checked, disabled, danger, keepOpen, onSelect }[]`, `trigger`, `className` |

- `onChange` gets the value, not the event.
- Label a control with `<label htmlFor={id}>`, the `label` prop or `aria-label`.
- Prop types are exported: `SelectProps`, `MenuProps`, `ToastOptions`…

```tsx
'use client';
import { Select, Switch, useAdmin } from '@n3wtou/mnml-cms/admin';

const { toast } = useAdmin();
<Select id="section" value={section} onChange={setSection} options={[{ value: 'posts', label: 'Posts' }]} />
<Switch checked={on} onChange={setOn} label="Confirm first" />
```
