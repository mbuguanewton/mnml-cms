---
title: "Drafts and publishing"
description: "Drafts, autosave, Publish, Discard changes and Unpublish, and what the site shows for each."
summary: "Drafts, Publish, Unpublish, and the list screen with filters and bulk actions."
url: https://mnml-cms.vercel.app/drafts-and-publishing
---

# Drafts and publishing

An entry is draft or published. The admin's dot:

- **Green:** published
- **Grey:** draft
- **Orange over green:** published, with unpublished changes

## Autosave

Edits to an existing entry save as you type.

| Action | Does |
| --- | --- |
| **Publish** | Draft goes live. |
| **Discard changes** (⋮) | Back to the live version. |
| **Unpublish** (⋮) | Off the site. Becomes a draft. |

- A new entry: **Create draft** or **Publish**.
- Invalid or empty required fields are not saved. The header says why.
- If someone else changed the entry, autosave stops and asks you to reload.

## On your site

`getEntry`, `getEntries`, `listEntries` and `listSlugs` return published entries only. A draft is a 404. Editors see drafts in live preview.

## Singletons

Save publishes. Add `drafts: true` for autosave and Publish:

```ts
settings: singleton({ label: 'Settings', drafts: true, fields: { /* … */ } }),
```

## Collection list

Search, sort, filter and page through entries. All options are optional:

```ts
posts: collection({
  label: 'Posts',
  titleField: 'title',
  basePath: '/blog',
  columns: ['title', 'category', 'date'], // table columns, in order
  filters: ['category', 'date'], // default: every filterable field. false: none
  columnChoices: ['category', 'date'], // what editors can show or hide. false: no Columns button
  fields: { /* … */ },
}),
```

- Columns: `text`, `url`, `date`, `datetime`, `number`, `boolean`, `select`, `reference`.
- Filters: `select`, `boolean`, `date`, `datetime`, `number`, `reference`.
- A wrong field name throws when the config loads.
- Editors' column choices are saved per browser. Filters follow the chosen columns.

## Bulk actions

Tick rows to **Publish**, **Unpublish** or **Delete** them. Up to 100 at a time. Entries that fail are reported; the rest go through.

Add your own in `createCms`. `run` is called once per entry, on the server:

```ts
listActions: {
  posts: [
    {
      name: 'refresh',
      label: 'Refresh on site',
      // danger: true,
      // confirm: 'Rebuilds each page.',
      run: ({ key, slug, entry }) => revalidatePath(`/posts/${slug}`),
    },
  ],
},
```

Throw an error to mark an entry as failed.
