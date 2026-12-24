---
title: "Upgrading"
description: "What each mnml-cms version added, what broke, and the steps to upgrade an older site."
summary: "What changed in each version and how to upgrade."
url: https://mnml-cms.vercel.app/upgrading
---

# Upgrading

Check the installed version first:

```sh
grep '"version"' node_modules/@n3wtou/mnml-cms/package.json
```

Upgrade one major at a time. Run the type check after each, and click through `/admin` before moving on. The [changelog](https://github.com/mbuguanewton/mnml-cms/blob/main/packages/cms/CHANGELOG.md) has every release.

## Versions

| Version | Adds | Breaking |
| --- | --- | --- |
| 0.1.0 | Initial release: singletons and collections; `text`, `textarea`, `date`, `url`, `image` (a string), `richtext`, `tags`, `array`; password login; Postgres JSON table. | |
| 0.2.0 | More field types (`select`, `boolean`, `number`, `reference`, `group`, `seo()`), derived values, drafts, `storage`, `AuthAdapter`, Media screen. | New `status` column (run `drizzle-kit push`). Public readers hide drafts, and `listEntries` returns `status`. `image` is `{ url, alt } \| null` (stored strings still read). Sessions are 24 hours and the cookie format changed. |
| 1.0.0 | Custom editor extensions and tools (`defineEditor`), headings 1–4. | Everything `cms-*` became `mnml-*`: CSS variables (`--mnml-*`), classes, Tailwind tokens; default `apiPath` is `/api/mnml` (was `/api/cms`); upload folder `.mnml-uploads`; cookies `mnml_session` and `mnml_preview`. |
| 1.1.0 | `fields.blocks()` and `block()`; `showIf` on any field. | |
| 1.2.0 | Autosave drafts, Discard changes, `drafts: true` on singletons. | No "Save draft" button. Behaviour change only; no API or database change. |
| 1.3.0 | `@n3wtou/mnml-cms/sync`: content export and import between databases. | |
| 1.4.0 | `references`, `datetime`, `default`, select labels, `min` / `max`, node forms, entry links, tables, focal point, image import. | No API or database change. `required` on `array` / `blocks` now means at least one item; the package's toolbar tools come before the site's own in each group. |
| 1.4.1 | Docs moved to https://mnml-cms.vercel.app; the README covers install and setup only. | No code change. |
| 1.5.0 | MCP server for agents. Markdown to rich text. | No API or database change. |
| 1.6.0 | Agent tokens from the admin, your own admin controls (`ui`), fullscreen editor, list paging and search. | The Drizzle schema file moved: `drizzle.config.ts` must use `schema: './node_modules/@n3wtou/mnml-cms/dist/server/content/db.js'` (was `dist/server/db.js`). No database change. Native selects, checkboxes, date and time popups are replaced by the admin's own, so CSS targeting those native elements in the admin may need a look. |
| 1.7.0 | List filters, columns and bulk actions, "Choose from uploads", "Create new" for references, `brand` logo. | No API or database change. Editors' column choices are saved in a `mnml_cols_<collection>` cookie. The collection list now uses the full page width. The Drizzle schema path is `dist/server/content/db.js` (since 1.6.0). |
| 1.8.0 | Drag to reorder rows, `cache` option. | No API or database change. `cache` is off by default: turn it on with `createCms(config, { cache: true })`. Content written outside the CMS (`db:import`, `sync`, SQL) shows up after the cache's `revalidate` time (default 3600 seconds). |
| 1.9.0 | Safe field changes: the admin shows old values ([Changing fields](https://mnml-cms.vercel.app/changing-fields.md)). | No API or database change. **Readers now return the field's empty value for a stored value that doesn't fit its field**, instead of passing it through; `next dev` logs a warning for each. Valid entries read as before. If your site relied on a wrongly typed stored value, fix the entry in the admin. |
| 1.10.0 | [Search](https://mnml-cms.vercel.app/search.md), [admin assistant](https://mnml-cms.vercel.app/assistant.md) (`npm i ai`), [Activity](https://mnml-cms.vercel.app/activity.md) and `actor`. | No breaking changes, and no database change: activity is stored in the entries table under `activity:<key>`. Search, the assistant and `actor` are off or unnamed until you set them. To use the assistant, `npm i ai` (an optional peer dependency; sites without it never load it). |
| 1.11.0 | Assistant panel sits beside the page. Sidebar collapses to icons. | No breaking changes and no database change. The panel no longer sets `padding-right` on `<body>`: remove any CSS of your own that worked around it. |
| 1.12.0 | Light / Dark / System admin theme, `theme` option ([your own toggle](https://mnml-cms.vercel.app/custom-admin-ui.md#your-own-theme-toggle)). | No breaking changes and no database change. **The theme is on by default, so editors on a dark OS get a dark admin.** Add `suppressHydrationWarning` to your `<html>`. If your site puts `.dark` on `<html>` itself (`next-themes` and the like), set `theme: false` in `createCms`. |
| 1.13.0 | Click a picked entry in a reference field to edit it in the side panel, which now has the same group tabs as the entry form. `width: 'half'` on a field puts two neighbouring fields side by side when the form is wide enough ([Field types](https://mnml-cms.vercel.app/fields.md)). | No breaking changes and no database change. The panel locks the page's scroll while it is open. |
| 1.14.0 | `write: true` on `assistant()` lets the assistant create entries and change other entries as drafts, with `create_entry` and `update_entry` ([Assistant](https://mnml-cms.vercel.app/assistant.md#let-it-save-drafts)). Links to what it saved show in the chat. | No breaking changes and no database change. Off by default. It never publishes, unpublishes or deletes. `create_entry` and `update_entry` are now reserved names for your own assistant tools: rename one if you used them. |
| 1.15.0 | The assistant is one chat for the whole admin: it follows you between pages, History lists chats from every page, and the panel opens on the latest chat. The open entry is an optional attachment (a chip you can detach), so you can ask or create entries from any page ([Assistant](https://mnml-cms.vercel.app/assistant.md#chat-history)). Fix: no more "script tag" console error when moving between admin pages. | No breaking changes and no database change. Browser chats from earlier versions are merged into one list (30 chats kept). **If your `assistant({ store })` has `turns(page)`, the panel no longer calls it:** add `recent({ request })`, which returns the signed-in editor's recent turns, or it uses browser history. |
| 1.16.0 | Deleting shows progress: the confirmation stays open with a spinner (through the redirect, for entries) and shows errors inside it. `confirm()` takes `onConfirm` and `pendingLabel` ([Options](https://mnml-cms.vercel.app/options.md)). The assistant's draft card lists the tools it ran, shows the entry's status and adds View draft / View entry buttons, and stays in the chat when you reopen it. Fix: the list search box keeps focus while you type. | No breaking changes and no database change. New admin route `GET <apiPath>/entry-status`. Sites with their own `assistant({ store })` now also receive `saved` (the drafts it saved) on each turn: store it as is, and it shows the cards again in History. |

## Upgrade steps

**0.1.x → 0.2.0**
1. Add the `status` column before deploying: `drizzle-kit push` against each database. Existing rows stay published.
2. Search the code for `image` fields used as a URL string and change them to `.url` (add `alt={…alt}`).
3. Draft entries now 404 publicly. That's expected.
4. Everyone signs in once.

**0.2.x → 1.0.0**
1. Rename CSS variables, classes and Tailwind tokens (`--cms-*`, `cms-prose`, `cms-root`, `cms-state`,
   `bg-cms-*`, `text-cms-*`, `font-cms-brand`) to `mnml-*`.
2. Either move `app/api/cms/[...route]/route.ts` to `app/api/mnml/[...route]/route.ts`, or keep
   `apiPath: '/api/cms'` in `createCms` (required if images were uploaded before, since their URLs contain `/api/cms/media/`).
3. Rename `.cms-uploads` to `.mnml-uploads` (and its `.gitignore` line).
4. Headings in rich text now go 1–4: add styles for `h1` and `h4`.
5. Editors sign in again.

**1.5.x → 1.6.0**
1. In `drizzle.config.ts`, change `schema` to `'./node_modules/@n3wtou/mnml-cms/dist/server/content/db.js'`. The old `dist/server/db.js` is gone, so `drizzle-kit push` fails until you do. The `@n3wtou/mnml-cms/db` and `/schema` imports are unchanged.
2. If your admin CSS targets native selects, checkboxes or date and time inputs, check `/admin`.

**1.0 → 1.x:** no breaking changes. 1.2.0 changes how editors save drafts, which is worth telling them. 1.4.0: check `required: true` on `array` / `blocks` fields, since entries with an empty list won't save until an item is added.

## What a project has

```sh
grep -n "blocks:\|showIf\|select:\|number:" node_modules/@n3wtou/mnml-cms/dist/define.d.ts node_modules/@n3wtou/mnml-cms/dist/schema/define.d.ts 2>/dev/null
ls node_modules/@n3wtou/mnml-cms/dist/sync.js node_modules/@n3wtou/mnml-cms/dist/sync/index.js 2>/dev/null  # 1.3.0+
ls node_modules/@n3wtou/mnml-cms/dist/table-entry.js node_modules/@n3wtou/mnml-cms/dist/editor/tables.js 2>/dev/null  # 1.4.0+
grep -rn "apiPath" src app 2>/dev/null | head                  # a kept '/api/cms'?
```
