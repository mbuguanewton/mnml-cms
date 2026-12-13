---
title: "Blocks"
description: "Pages made of different kinds of sections with fields.blocks() and block()."
summary: "Build pages from different kinds of sections."
url: https://mnml-cms.vercel.app/fields/blocks
---

# Blocks

Each kind of section has its own fields.

```ts
sections: fields.blocks('Sections', {
  hero: block('Hero', { title: fields.text('Title'), image: fields.image('Image') }),
  posts: block('Posts', { count: fields.number('How many') }),
  divider: block('Divider', {}),
}),
```

## In the admin

- "Add section" opens the block list (search box above eight blocks).
- Editors see only the picked block's fields.
- `block(label, fields, { description })`: one-line hint in the list.
- `fields.blocks(…, { addLabel })`: renames the button.
- Drag a section by its grip to reorder (or focus the grip and use the arrow keys). See [Reordering lists](https://mnml-cms.vercel.app/fields.md#reordering-lists).

## Reading

Each item stores its block key as `kind`. Check it to narrow the type: after `section.kind === 'hero'`, `section.image` is typed.

- `kind` is reserved: no block field may be named `kind`.
- A `kind` no longer in the config is dropped on read, and gone from the entry on its next save.
