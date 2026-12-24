# Changelog

## 1.16.0

### Minor Changes

- 20a57a9: The assistant's "Draft created" card now shows the tools it ran and a "View draft" button. The `saved` event of `<apiPath>/ai/chat` carries a new `tools` array (the tool names called so far in the answer).

  The draft card stays in the chat: drafts the assistant saved are recorded on the turn (`saved` on `AssistantTurn`), so reopening a chat from the History menu or a site's `store` shows the cards again instead of only the text.

  The card also shows where the entry stands now (draft, published, or published with unpublished changes) and adds a "View entry" button once it is live. It looks again whenever the window gets focus. New admin route: `GET <apiPath>/entry-status?key=&slug=`.

- 8c168c6: Deleting shows progress. The confirmation dialog stays open with a spinner while the request runs (and while the page changes, after deleting an entry), shows an error inside the dialog if it fails, and a toast confirms it. Entry delete, media delete and token revoke now share one `DeleteAction` component. `confirm()` from `useAdmin()` takes two new options, `onConfirm` (async work the dialog waits for; return a message to show as the error) and `pendingLabel`.

### Patch Changes

- edafb69: The search box in collection lists keeps focus while you type. The list no longer remounts when the search changes.

## 1.15.0

### Minor Changes

- 878eb81: The assistant is one chat for the whole admin. Moving to another page keeps the conversation, History lists chats from every page, and opening the panel (or reloading) carries on in the latest chat. The open entry is now an optional attachment: a chip above the box that you can detach, so you can also create entries from any page (with `write`). A fill is never applied to a different form than the one it was asked about.

  Browser history from earlier versions (one list per page) is merged into the one list on first use; the browser keeps 30 chats instead of 12 per page. Sites that keep chats in their own database: the panel now reads them with the new optional `store.recent({ request })`, which should return the signed-in editor's recent turns. `store.turns(page)` is no longer called by the panel; until you add `recent`, those sites use browser history.

### Patch Changes

- 9a3947a: Fix the React console error "Encountered a script tag while rendering React component" when moving between admin pages. The theme script only runs in the server's HTML, so on the client it is now an inert data block.

## 1.14.0

### Minor Changes

- 956b8d6: New `write` option for `assistant()`: the assistant can create entries and change other entries as drafts, with `create_entry` and `update_entry` (the MCP server's tools). Off by default. It never publishes, unpublishes or deletes, and the entry open in the editor still uses `fill_entry`. Saved drafts show as links in the chat. `create_entry` and `update_entry` are now reserved tool names.

## 1.13.0

### Minor Changes

- b848c72: Click a picked entry in a reference field to edit it in the side panel, the same one "Create new" opens.
- b848c72: New `width: 'half'` field option: two neighbouring `half` fields sit side by side in the editor and in the reference side panel. They stack on narrow forms. Layout only, stored data is unchanged.

## 1.12.0

### Minor Changes

- f27c507: The admin has a theme: Light, Dark or System, from three icon tabs at the foot of the sidebar, and a **Preferences** dialog with an Appearance section.

  - It is on by default and System follows the OS, so **editors on a dark OS get a dark admin**. The choice is kept in the browser, and `.dark` is put on `<html>` before the page is painted. Add `suppressHydrationWarning` to your `<html>`.
  - **If your site puts `.dark` on `<html>` itself** (`next-themes` and the like), set `theme: false` in `createCms()` so the two don't fight.
  - Your own toggle: the new `ThemeToggle` slot of `ui`. `useTheme()` and `<ThemeToggle />` are exported from `@n3wtou/mnml-cms/admin`.

### Patch Changes

- 7f2552c: Fix: the assistant failed on questions that made it list or read entries ("What pages do I have?") with an `invalid_union` error ("received Date"). The read tools handed the AI SDK the `createdAt` / `updatedAt` Dates as they came from the database, and the SDK takes only JSON. The tools now return plain JSON, so the same applies to `cms.tools()`.

## 1.11.0

### Minor Changes

- 8abc5f8: The assistant's panel is now a column of the admin layout instead of a fixed layer, and the sidebar can collapse to icons.

  - Fix: on sites whose `<body>` is not the full window, the panel could float away from the edge and cover the page. The panel no longer sets `padding-right` on `<body>`: it sits beside the page and opening it pushes the page over. On a phone it still covers the page.
  - The sidebar has a **Collapse** / **Expand** button (icons only, names as tooltips). The choice is remembered in the browser. On windows under 1440px wide it collapses by itself while the assistant is open, until the editor chooses.
  - The entry preview pane shows by the room the page has, not by the window width, so it hides when the assistant or the sidebar leaves too little.

## 1.10.0

### Minor Changes

- 1c7a8e3: Activity for each entry and singleton: a log of who saved, published, unpublished, discarded or deleted it, and when. Open **Activity** in the entry's **⋮** menu.

  - Recorded on every write through the admin, bulk actions and the MCP server. Each event has the time, who (the editor, an agent by token name, or the assistant) and the fields that changed. A run of autosaves is one event.
  - When the assistant runs tools or fills fields on an entry, its event shows the question, the tools it ran with their input, and each field before and after. It works without an assistant `store`.
  - `actor: (request) => ({ label, id? })` on `createCms()` names the editor. Default "Admin".
  - Kept as rows in the entries table under `activity:<key>`: no new table, no `drizzle-kit push`. The last 200 events of each entry are kept, and a failure to log never fails a write.

- e495dd9: An assistant in the admin: a chat panel that knows the open page, answers questions from your content and fills fields for the editor to review. Off by default; nothing changes for sites that don't turn it on.

  - `ai: assistant({ model })` in `createCms()`, with `assistant` from `@n3wtou/mnml-cms/ai`, adds a button at the bottom right of every admin screen that opens the panel. It runs on the Vercel AI SDK: install `ai` (an optional peer dependency; sites that don't use the assistant never load it). `model` is an AI Gateway id such as `'anthropic/claude-sonnet-5-5'` (set `AI_GATEWAY_API_KEY`; automatic on Vercel), or any AI SDK model such as `google('gemini-2.5-flash')`. The package has no provider code.
  - The panel's open state is in the URL (`?assistant=1`): a link or a reload opens it, and going to another page keeps it open with a fresh chat there.
  - `assistant({ name, tone })`: `name` (default 'Assistant') renames the button and panel and what the model calls itself; `tone` is a sentence about how it should write.
  - `assistant({ tools })`: your own tools, made with `tool()` from `ai`, as an object or a function of the open page. They run on your server for signed-in editors and can do what your code does, so keep them to reading. Names of the built-in tools are reserved.
  - `cms.tools()` returns the CMS's read tools in the AI SDK's format for your own agent or RAG code: `streamText({ model, tools: cms.tools() })`. By default they see published content only (search, the schema, published list and get), so they are safe behind a public chatbot; `cms.tools({ drafts: true })` adds drafts and unpublished edits, for signed-in editors only. `cms.tools({ collections: ['posts'] })` limits what they see. They cannot write.
  - On an entry the assistant sees the fields and the form's current values. It can ask for a summary, a new title, or to fill empty fields. Values land in the form as unsaved edits with an Undo button; each field is checked like a save first, and rich text can be Markdown. The assistant cannot save, publish or delete.
  - Earlier chats: a History button lists the chats of the page the editor has open and reopens one; New chat keeps the old one. By default they are kept in the browser (`localStorage`), per page, as turns (words only, never the form's values); the last 12 chats are kept and the oldest goes whole. Delete removes one.
  - `assistant({ store })` keeps a record of what the assistant did in your own database: one row per question with the answer, the tools it called, what it put in the form (fields, before and after values, what was dropped), model, usage and duration. You write the store (`record(turn, { request })`, and optionally `turns(page, { request })` so the History menu reads from your table, without Delete); the package has no database code. `groupTurns()` rebuilds chats from turns. `GET <apiPath>/ai/chats?page=` serves them to admins.
  - Replies are shown as Markdown by a small built-in renderer (no new dependency, no raw HTML). It is a `Markdown` slot of the `ui` option, so a site can swap in its own renderer; `Markdown` is exported from `@n3wtou/mnml-cms/admin` too.
  - It answers questions about the site with the same read tools as the MCP server, and `search_content` when `search` is on.
  - `POST <apiPath>/ai/chat` streams the answer. Signed-in editors only, 20 questions a minute for each client, capped request size.

- 9873b92: Search over published content, for agents and RAG. Off by default; nothing changes for sites that don't turn it on.

  - `search: { index }` in `createCms()` adds `cms.search(query, { collections, limit })` and a `search_content` tool on the MCP server (limited to the collections a token can read). It works with any `storage`.
  - The index is yours, like image storage: you pass a `SearchIndex` (`put`, `remove`, `query`, optional `prune`) for Postgres, pgvector, Mongo, Convex, Algolia and so on. The package has no index, no embedding code and no database-specific search code. The docs and `example/` have tested adapters to copy: Postgres full-text, and pgvector with OpenAI or Gemini embeddings. Helpers: `searchEntry()`, `fuseMatches()`.
  - Each hit is the best passage of one entry: `{ key, slug, title, url, field, snippet, text, score }`. Drafts are never indexed.
  - Publish, unpublish and delete keep the index up to date after the response is sent. A failure is logged and never fails a save.
  - `cms.search.reindex()` rebuilds the index (an entry that fails is reported in `failed`, not fatal); `createSearch()` from `@n3wtou/mnml-cms/sync` does it from a script. Run it once for existing content.
  - `search: { route: ['posts'] }` adds a rate-limited public `GET <apiPath>/search?q=` for those collections (`true`: all of them). Off by default.

## 1.9.0

### New features

- a5aff4d: Change a field while entries hold content, and the admin now asks instead of crashing or silently overwriting. A stored value that no longer fits its field (rich text to text, a removed `select` option, text to date or references) shows a card in place of the field: the old value, a suggested conversion where there is one (editable, checked as the field's kind of value, with a note on what it loses; **Use this**), and **Remove**, which drops it and brings back the normal empty field. A banner counts them, a row with a card opens by itself, and autosave and Publish wait until each is settled, so the old content is never overwritten by accident. Entries with a `date`, `references` or `image` holding the wrong kind of value used to crash the admin page (500); they open now. Save errors name the field's label.

  Readers (`getEntry`, `getEntries`, `listEntries`, `getSingleton`) now return the field's empty value for a stored value that doesn't fit, instead of passing it through, and `next dev` logs a warning for each entry and field. Valid entries read as before; if your site relied on getting a wrongly typed stored value, it now gets the empty one. Stored data is not changed. New example script `pnpm --filter example db:mismatch` makes entries with stale values. See [Changing fields](https://mnml-cms.vercel.app/changing-fields).

### Patch Changes

- 3f1ae08: Fix: the "Add section" list and the entry picker (`reference` and `references` fields) no longer push the page. They opened as plain boxes in the page layout, so near the bottom of a form they made the page taller and left empty space after closing, and they ran off the bottom of a short window. They are now popovers like the other admin menus: above the page, flipped above the button when there is no room, shrunk to fit (the list scrolls inside), and following the button when the page scrolls.

## 1.8.0

### New features

- d7d893b: Drag to reorder in `array`, `blocks` and `references` fields. A grip on each row replaces the up and down arrows: drag it with a mouse, finger or pen, or focus it and use ↑ ↓ Home End (a screen reader hears the new position). An open row stays open while it moves, and a row's validation errors move with it (also when a row is removed). No change to stored data or the API. The "Move up" and "Move down" buttons are gone from the admin. See [Reordering lists](https://mnml-cms.vercel.app/fields#reordering-lists).
- 18754b4: New `cache` option: `createCms(config, { cache: true })` keeps published reads (`getSingleton`, `getEntry`, `getEntries`, `listEntries`, `listSlugs`) between requests. Each save, publish, unpublish or delete drops what was cached for that collection, even with your own `revalidate`. Draft Mode, `all: true` and the admin read fresh data. `{ revalidate }` sets the longest a read may live (default 3600 seconds), which matters for content written outside the CMS. Off by default; recommended. Built on `unstable_cache`; test it first if your app uses `cacheComponents`. See [Caching](https://mnml-cms.vercel.app/reading-content#caching).

## 1.7.0

### New features

- de5bc01: Admin collection lists get filters and sortable columns. A Filters button opens a panel with a filter for each `select`, `boolean`, `date`, `datetime`, `number` and `reference` field, plus Status (Draft, Changes, Published); set filters show as chips and combine with search and paging. Click a column header to sort (ascending, descending, default); empty values go last. State is in the URL (`?status=…&f.category=news&sort=f.date&dir=desc`). New `filters` option on `collection()` picks the filters (field names, in order; `false` hides the control) and new `columns` picks the field columns (the first links to the entry, then Slug and Status). A name that isn't a field, or can't be filtered or shown, throws when the config loads. Not breaking: without the options the table is as before and every filterable field gets a filter. Filters need JavaScript.
- 4050eb1: Select rows in a collection's list and act on many entries at once. A checkbox on each row (and one in the header for the page) opens a bar with Publish, Unpublish and Delete; a button is disabled when it would do nothing. Unpublish and Delete ask first, saying how many are published. Each entry is saved like a single one (validated, `revalidate` / `onChange` run); one that can't be published is reported and the rest go through. New `listActions` option on `createCms` adds your own buttons per collection: `{ posts: [{ name, label, danger?, confirm?, run({ key, slug, entry }) }] }`. New admin route `bulk` (up to 100 entries). Not breaking.
- 4eb0d97: Create a referenced entry without leaving the form. `reference` and `references` fields get a **Create new** button that opens a side panel with the target collection's form: Publish, or Save draft, then the new entry is picked. Panels can stack (a reference inside the panel has its own). Turn it off per field with `createNew: false`. New admin route `reference/schema`. Not breaking.
- 756eae6: Reuse uploads, and delete many at once. With a media storage that can `list`, an `image` field gets "Choose from uploads" and the rich text Image tool opens the same picker: stored files newest first, search by name, and "Upload new" inside it. The Media page gets a Select mode (checkbox per file, Select all, Select unused, Clear, Delete) with one confirmation that warns about files still used in entries; files that fail are reported and the rest are deleted. New admin route `media/list`, and `media/delete` also takes `keys` (up to 100). Not breaking; `media/delete` with a single `key` works as before. Fix: closing a dialog opened from the fullscreen editor no longer leaves fullscreen.

### Minor Changes

- 408a39a: Editors choose which columns the collection list shows. A Columns button opens a menu with a check mark for Slug, Status and every field that can be a column (`text`, `url`, `date`, `datetime`, `number`, `boolean`, `select`, `reference`); the first column always shows, the menu stays open while you tick, and Reset to default goes back. The choice is kept per collection in a cookie, `mnml_cols_<collection>` (set on the admin path for a year, only when an editor changes columns), and the server renders it. Filters follow the chosen columns: a field's filter shows only while its column does (Status with the Status column), and a filter on a hidden column is ignored until the column returns; before a choice every filter shows as configured. New `columnChoices` option on `collection()` limits the menu to the field names you list, or `false` hides the button. `MenuAction` gets an optional `keepOpen` for on/off items. The list now uses the full width of the page (it was capped at the form width, so extra columns overflowed); at narrow widths it scrolls inside its card. Not breaking: without a choice, the table is as before.
- da77e09: New `image` field design in the admin. An empty field is a drop zone (drop a file, click, or "browse"; "Choose from uploads" when the storage can list). A filled field is a wide preview with an icon toolbar on top (Replace, Choose from uploads, Focal point, Remove) and a `filename · width×height` chip, so the actions no longer overflow in narrow columns. Not breaking: the stored value and API are unchanged.
- 53cf01a: Show your logo in the admin. `brand` now also takes `{ name, logo }`, where `logo` is a URL, `{ src, dark?, alt?, wordmark? }` (a dark-theme image, or a wordmark that hides the name) or a React element. It shows in the sidebar and on the sign-in page, and falls back to the letter tile if the image fails to load. A string `brand`, or a function returning one, works as before. New types `BrandOption` and `BrandLogo`.

### Patch Changes

- c87430a: Docs: the Drizzle schema path in the README, getting started and upgrading now matches 1.6.0. The file moved from `dist/server/db.js` to `dist/server/content/db.js`, so `drizzle.config.ts` needs `schema: './node_modules/@n3wtou/mnml-cms/dist/server/content/db.js'` after upgrading to 1.6.0 (`drizzle-kit push` fails with the old path). `AGENTS.md` and the upgrading checks point at the current `dist/` paths.
- abcc34d: The admin login page now fills the full height of the window and centres its card, also on sites whose `<body>` is not a flex column (the background used to stop below the content).
- f72ca2b: Agent access: tokens from `mcp.tokens` ("from config") now show a Revoke button. They live in your config, so it opens a dialog saying to remove the token from the config or its environment variable and redeploy; it keeps working until then. Tokens created in the admin revoke as before.
- ee4a228: `CHANGELOG.md` is now in the published package, so the npm page and `node_modules` show the release notes (1.5.0 and 1.6.0 were missing).

## 1.6.0

### Minor Changes

- 44084b0: Agent tokens from the admin. `mcp: { adminTokens: true }` adds an "Agent access" page in `/admin` where editors create MCP tokens (name, scopes, content), see when each was last used, and revoke them. A new token (`mnml_…`) is shown once, with a ready `claude mcp add` command; only its SHA-256 hash is stored, in the entries table (no migration). A revoked token gets 401 on its next request. `mcp.tokens` from the config keep working alongside, and names are unique across both. `mcp.tokens` is now optional.
- 5dd2f56: Own admin UI components, no new dependencies. `Select` (a keyboard listbox in a popover) replaces the native select. `Checkbox` and `Switch` replace native checkboxes (boolean fields, login, Agent access). Number, date and datetime inputs keep the browser's pickers but look the same in every browser, light and dark. Toolbar `title=` hints are now tooltips that also show on keyboard focus. Save results show as toasts, also on phones. `@n3wtou/mnml-cms/admin` exports `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Tooltip` and their prop types, and `useAdmin()` adds `toast()`, for custom admin pages. Not breaking: `--mnml-*` variables are unchanged; the new `mnml-input` class sits on inputs.
- 19ad194: New `ui` option: use your own components (e.g. shadcn) for the admin's Button, Input, Textarea, Select, Checkbox, Switch, Tooltip and Menu. Build it with `uiProvider(slots)` from `@n3wtou/mnml-cms/admin`; slots you leave out keep the built-in ones. On admin pages a token bridge points shadcn's variables (`--primary`, `--border`, `--popover`…) at the admin's `--mnml-*` tokens, so your components match the admin while the rest of your site keeps its theme. `useAdminPortal()` gives popovers a portal target inside the admin's modal dialogs. New `mnml-admin` class on the admin's root. Not breaking. See [Custom admin UI](https://mnml-cms.vercel.app/custom-admin-ui).
- f5110bb: Own date picker for `date` and `datetime` fields: type `YYYY-MM-DD` or pick from a calendar popover (arrows, Home/End, PageUp/PageDown by month, Shift by year, Enter, Escape). Impossible dates are marked invalid. Datetime fields take `YYYY-MM-DD HH:mm` in one box, with the time picked in the calendar (a time row with hour and minute lists, and Done; no native time popup); picking another day keeps the time. `DatePicker` takes `time` for a separate time box, or `time` + `timeInCalendar` for the combined one. Touch screens keep the browser's own picker. New `DatePicker` component and `DatePicker` slot for the `ui` option. No new dependencies (date maths on the existing `date-fns`). Not breaking.
- bfda5b0: Rich text editor: the toolbar stays on one row and tools that don't fit move into a "More tools" menu. New fullscreen mode (expand button at the toolbar's right end; Escape closes it) with the entry title and save status in its header and each tool's name shown next to its icon. The inline editor has a fixed height that scrolls and can be dragged taller, like a textarea. The image alt text input moved from the toolbar to its own bar under it. New `Menu` component (and `MenuProps`, `MenuAction` types) in `@n3wtou/mnml-cms/admin`. Not breaking.
- 990fba2: Admin collection lists page and search. 25 entries a page with Previous / Next and a "26–50 of 80" label; a search box filters by title or slug (case-insensitive) as you type, or on Enter without JavaScript. Page and search are in the URL (`?q=…&page=2`).

## 1.5.0

### Minor Changes

- 6ddceb3: Docs for agents, all generated from the docs site's pages.

  - Every docs page is served as Markdown at its URL plus `.md` (e.g. `/fields/blocks.md`), with `title`, `description` and `url` in its frontmatter. `/llms.txt` and `/llms-full.txt` list and bundle them.
  - MCP: a `docs` tool (scope `read`) returns the `.md` links of the pages matching a topic.
  - `AGENTS.md` in the package: where the types and docs are, and the rules agents break most.
  - New docs pages: "Common mistakes" and "Upgrading".

- 5dcf272: MCP: rich text as Markdown. Agents can send a Markdown string for any `richtext` field (nested ones too), and the server converts it to Tiptap JSON. Headings, bold, italic, strike, code, links, lists, quotes, code blocks, images and horizontal rules convert. Tables and raw HTML are refused with a field error; send Tiptap JSON for those. `get_entry` and `list_entries` take `richText: 'markdown'` to return rich text as Markdown. Nodes Markdown can't express come out as `<!-- mnml:<type> -->`, with `lossy: true`.

  `markdownToRichText` and `richTextToMarkdown` are exported from `@n3wtou/mnml-cms/sync` for import scripts.

  Fix: MCP `publish` and `unpublish` no longer fail on entries saved before a field was added.

  New dependency: `@tiptap/markdown`. Not breaking.

- 2d3b79f: MCP server for agents. Set `mcp: { tokens: [{ name, token, scopes, collections }] }` in `createCms` to serve it at `<apiPath>/mcp` (Streamable HTTP). Agents authenticate with a bearer token, separate from the admin login. Scopes are `read`, `draft` (the default with `read`), `publish` and `delete`, and a token can be limited to some collections. Tools: `get_schema`, `list_entries`, `get_entry`, `search`, `create_entry`, `update_entry`, `validate_entry`, `diff_entry`, `publish`, `unpublish`, `discard_draft`, `delete_entry`, `upload_media_from_url` and `get_preview_url`. Agent writes are drafts. They use the same validation and write path as the admin. `delete_entry` and `discard_draft` only make a request: the entry page in the admin shows it, and an editor approves or rejects it there. A discard is refused if the draft changed after the request. Like admin saves, everything except pending edits to a published entry runs `revalidate` and `onChange` (creating a draft, publishing, unpublishing, deleting), with `change.by` set to the token's name. `upload_media_from_url` only fetches public https hosts, checked again on every redirect.

  Also new: `listEntries` returns `createdAt` and `updatedAt` for each entry. `<apiPath>/preview/open?key=&slug=` opens an entry's latest version in Draft Mode, for signed-in admins only.

  Not breaking. No database change.

## 1.4.1

### Patch Changes

- 0a01846: The README now covers install and setup only; the full documentation moved to the docs site at https://mnml-cms.vercel.app, which is also the package's `homepage`.

## 1.4.0

### Minor Changes

- 20c226a: New `fields.datetime(label)`: a moment in time, stored in UTC as one ISO format (`2026-11-18T14:30:00.000Z`), so `orderBy` sorts it chronologically. The admin edits it with a `datetime-local` input in the editor's time zone and names that zone. Saved values need a `Z` or an offset and are converted to UTC; impossible dates are rejected. Works with `default` (e.g. `() => new Date().toISOString()`). Adds `date-fns` as a dependency.
- 123ad2f: Rich text can link to other entries. `tools.reference({ name, label, icon, collection })` picks a published entry and inserts `{ type: name, attrs: { collection, slug } }`; `referenceNode({ name })` is a ready-made node for it, shown in the editor as a card with the entry's title. `collectReferences(doc)` lists the entries a document links to (`{ collection, slugs }[]`), for loading them before rendering. Node forms (`tools.node`) also accept `reference` fields. Adds an admin-only `references` API route that the pickers use.
- 7f29722: Fields can have a `default`: a value, or a function that returns one, type-checked against the field (a `select` default must be one of its options). New entries, never-saved singletons, new array items and new blocks start with their fields' defaults; reading existing entries never applies them. A function default runs when the entry form opens. New `initialValues(fields)` returns the values something starts with.
- a693bc4: Image focal point: image values can store an optional `focalX` / `focalY` (0–1, both or neither), set in the admin by clicking a larger preview or with the arrow keys, with a Reset button. Uploading a new image clears it. `focalPosition(image)` returns the CSS `object-position` for it (`"50% 50%"` without one). Existing images read unchanged.
- 3fd1acd: `array` and `blocks` take `min` and `max`, like `references`; `required` means at least one item. Saving outside the limits fails with an error on the field ("Add at least 1 item"), autosave pauses with the same reason, and the admin disables Add at `max` and says why. The `reference` and `references` pickers are now a search box (combobox) that filters published entries by title or slug, with keyboard and mouse picking; a single `reference` shows the picked entry with a clear button.
- c92fea9: Editor tools can ask for values in a form. `tools.node({ name, label, icon, group, fields, preview })` adds a button that opens a form in the admin's dialog (built from mnml fields and validated like an entry), then inserts the node; in the editor the node shows as a card that double-click edits. `nodeAttributes(fields)` gives the node's extension one attribute per field. A tool's `run` now also gets `{ form, confirm, alert }` as its second argument; existing `run(editor)` tools keep working.
- fb51e7d: New `fields.references(label, collection, { min, max })`: an ordered list of entry slugs, with a picker in the admin to add, reorder and remove entries (Add is disabled at `max`). Validation drops blanks and repeats and checks `min` / `max`; `required` means at least one. New `cms.getEntries(collection, slugs)` reads several published entries in one query, in the order given. Custom `EntryStorage` adapters can add an optional `readRowsBySlug(collection, slugs)`; without it, `getEntries` falls back to `readRows`.
- cd20a9a: New `mediaImporter(storage)` and `importRemoteMedia(url, storage)` in `@n3wtou/mnml-cms/sync`: copy images from another site (e.g. `cdn.sanity.io`) into the site's media storage for migration scripts, returning the URL for an `image` field. Idempotent: each source URL is stored once and found again on later runs through the storage's `list()`. Only https JPEG/PNG/WebP/GIF/AVIF images up to 4 MB by default (`maxBytes`).
- 2000666: `<RichText>` can render nodes with your own React components. Map node names to components in `defineEditor({ components })` (used by every `<RichText editor={editor}>`) or pass `components` to one `<RichText>`, which wins for the same node. Each component gets the node as Tiptap JSON, its `attrs` and its rendered `children`. Nodes without a component render through `renderHTML` as before. New types: `RichTextComponents` and `RichTextNodeProps` from `@n3wtou/mnml-cms/editor`.
- 00fdcc2: Tables in rich text: `import { tables } from '@n3wtou/mnml-cms/table'` and spread `tables.extensions` and `tables.tools` into `defineEditor`. Adds an "Insert table" button, and a small toolbar above the table (while the cursor is in it) for rows, columns, the header row and deleting the table. `<RichText>` renders a plain `<table>`; the admin has table styles. A separate entry point, so sites without tables don't load the table code. Tools can now take `visible(editor)` to show only sometimes, and `context: '<node>'` to show in a small toolbar above that node instead of the main toolbar. In each toolbar group, the package's ready-made tools now come before the site's own.
- 820c741: Select options can have labels: `fields.select('Category', ['news', { value: 'guide', label: 'How-to guide' }] as const)`. The admin shows the labels, entries store the values, and the value type is still inferred. New `selectLabel(field, value)` gives the label for showing a value on the site. A stored value that is no longer an option shows as "(unavailable)" in the admin.

### Upgrade notes

No breaking changes and no database change; stored content reads as before. Two behaviour changes to know about:

- `required: true` on an `array` or `blocks` field now means at least one item. Entries where such a list is empty won't save (or autosave) until an item is added.
- In each editor toolbar group, the package's ready-made tools now come before the site's own.

## 1.3.0

### Minor Changes

- 72e6103: Move content between databases (dev to prod and back). New entry `@n3wtou/mnml-cms/sync` with `exportContent`, `planImport`, `applyImport`, `describePlan` and `missingMedia`, which work on any `EntryStorage` and need no Next.js, so they run from a plain script. The example has `pnpm db:export`, `db:import` and `db:sync`.

  - Modes: `add` (only what the target lacks), `overwrite`, `replace` (make the target match, deleting the rest).
  - `--from-env-file`, `--to-env-file` and `--env-file` read the database URL from an env file (e.g. `.env.production`) instead of a variable, so dev and prod can each have their own `DATABASE_URL`.
  - Dry run unless `--apply`; a non-local database also needs `--yes`; the target is backed up to `.mnml-backups/` first; entries are validated against the config and nothing is written if any don't fit.
  - Moves the config's collections and their autosaved drafts. Not sign-in state, preview copies or uploaded files: files the content uses that the target doesn't have are listed.

## 1.2.0

### Minor Changes

- f4893be: Drafts autosave, like Sanity. Edits to an existing collection entry are saved as its draft about 1.5 seconds after you stop typing, and the live version only changes on **Publish**. The "Save draft" button is gone; **Discard changes** (in the "⋮" menu) goes back to the live version. A new entry is stored with **Create draft** (or published straight away) and autosaves from then on.

  - Autosave only stores valid data: while a field is invalid or a required one is empty, the header says what is wrong and nothing is saved (leaving the page warns first). Publish never fails on a stored draft.
  - If the entry was changed somewhere else since the form opened, autosave stops and asks for a reload instead of overwriting.
  - Live preview follows autosave and no longer writes its own copy of every change.
  - New `drafts: true` option on `singleton()` gives a singleton the same autosave, Publish and Discard changes. Off by default: a singleton's Save still publishes straight away.
  - No database change. Existing saved-but-unpublished changes are the draft.
  - The preview banner now reads "unpublished changes are shown".

- 2963a93: `blocks` fields add a section from one "Add section" button that opens a picker, instead of a row of buttons that grows with every block. The picker has a search box once there are more than eight blocks and works with the keyboard. `block(label, fields, { description })` adds a one-line hint under each block's name, and `fields.blocks(label, blocks, { addLabel })` renames the button.

### Patch Changes

- ec555b3: The sign-in form no longer puts the password in the URL when it is submitted before the page's JavaScript is ready (or without JavaScript): it now posts to the login route, which signs in and redirects, or redirects back to the login page with an error. Signing in with JavaScript is unchanged.

## 1.1.0

### Minor Changes

- 8544bca: New `blocks` field for pages built from different kinds of sections: `fields.blocks('Sections', { hero: block('Hero', { … }), … })`. Each section is one of the blocks, with its own fields in the admin and a `kind` to narrow on when rendering. Stored items are `{ kind, …fields }`; items whose kind is not in the config are dropped on read.
- 8544bca: Conditional fields: `showIf` on any field shows it only while its sibling fields match, e.g. `fields.url('URL', { showIf: { type: 'link' } })`. Hidden fields are not validated and keep their stored value. A `showIf` that names a field that is not a sibling throws when the config loads.

## 1.0.0

### Major Changes

- 809ddb3: Everything named `cms-*` is now `mnml-*`.

  - CSS variables `--cms-*` → `--mnml-*` (e.g. `--mnml-primary`, `--mnml-font-brand`), classes `cms-prose` / `cms-root` / `cms-state` → `mnml-*`, and the Tailwind tokens `bg-cms-*` / `text-cms-*` / `font-cms-brand` → `bg-mnml-*` / `text-mnml-*` / `font-mnml-brand`. Rename any overrides in your CSS.
  - The default `apiPath` is `/api/mnml` (was `/api/cms`): move `app/api/cms/[...route]/route.ts` to `app/api/mnml/[...route]/route.ts`. Images saved before are stored as `/api/cms/media/…` URLs, so existing sites should keep `apiPath: '/api/cms'` (or rewrite those URLs in the entries) — otherwise those images 404 and the Media screen lists them as unused.
  - `localMedia()` stores files in `.mnml-uploads` (was `.cms-uploads`): rename the folder and its `.gitignore` entry.
  - Cookies are `mnml_session` and `mnml_preview`, so editors sign in again once after upgrading.
  - Docs and the example use `mnml.config.ts`, `src/mnml.ts` and `src/mnml-editor.ts` (file names are your choice; nothing in the package depends on them).

### Minor Changes

- 809ddb3: Extend the rich-text editor with your own Tiptap extensions and toolbar buttons.

  - New entry `@n3wtou/mnml-cms/editor` with `defineEditor({ extensions, tools })` and ready-made `tools.underline`, `tools.strike` and `tools.horizontalRule`. `extensions` is added to the defaults, or a function that gets the defaults and returns the full list.
  - `editorProvider(config)` from `@n3wtou/mnml-cms/admin` makes the client component to pass as the new `editor` option of `createCms`.
  - `<RichText>` takes an `editor` prop so the site renders with the same extensions.
  - The toolbar is grouped (history, text style, formatting, blocks, inserts; tools take an optional `group`), and its heading and quote buttons are now one text-style menu (Paragraph, Heading 1–4, Quote). Headings now go from level 1 to 4 (was 2 and 3); add styles for `h1` and `h4` to your site's rich-text CSS.

## 0.2.0

### Minor Changes

- 7a4a45a: New fields, a publish workflow, and sorted reads.

  - New fields: `select`, `boolean`, `number`, `reference`, `group`, and `seo()` (a ready-made group, with `seoMetadata()` to turn it into Next.js `Metadata`).
  - `derived` values on singletons and collections (computed on read, typed, usable in `orderBy`/`filter`, shown read-only in the admin form; place them with `derive(fn, { after, label })`), plus `plainText()` and `readingTime()` helpers.
  - `listEntries(key, { orderBy, order, filter, limit, offset })`.
  - Draft/published status for collection entries, with "Save draft", "Publish" and "Unpublish" in the admin, a status dot, and pending changes on published entries (saved as a draft without touching the live version).
  - Tabs in the admin form for entries with `group` fields (All fields, General, one per group).
  - `storage` option: pass your own `EntryStorage` (five plain queries) to use Prisma, Kysely or plain SQL instead of Drizzle. `drizzleStorage()` is the built-in adapter.
  - Media screen in the admin: lists stored files, where each is used, and deletes them. `MediaStorage` gains optional `list()` and `delete()` (implemented by `vercelBlobMedia` and `localMedia`).
  - A built-in confirm/alert dialog (`useAdmin().confirm()` / `.alert()`) replaces the browser's `confirm()` and `alert()` for deleting entries and media.
  - Authentication: `auth` also accepts an `AuthAdapter` (`isAdmin`, a `login` component shown in the admin's login card or a `loginUrl`, `signOut`) to use your own login. The built-in login now locks an IP out for 15 minutes after 5 failed attempts, ties sessions to the password and a "Sign out everywhere" counter, and renews a 24-hour session while the editor is active.
  - Image alt text, for `image` fields and for images in rich text.

  Breaking:

  - **Sessions are 24 hours (renewed while active), and the cookie format changed.** Everyone signs in once after upgrading.
  - **New `status` column.** Run `drizzle-kit push` once before upgrading. Existing rows stay published.
  - **Public readers hide drafts.** `listEntries`, `getEntry` and `listSlugs` only return published entries (the editor's live preview still shows the draft). `listEntries` now also returns `status` per item.
  - **`image` fields are `{ url, alt } | null`** instead of a string. Strings already stored are still read (as `alt: ''`), so no data migration is needed, but code that uses the value as a URL must read `.url`.

## 0.1.0

- Initial release: extracted from a portfolio site into a standalone package.
