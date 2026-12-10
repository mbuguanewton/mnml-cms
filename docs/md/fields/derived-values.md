---
title: "Derived values"
description: "Read-only values computed from an entry's fields (derive, readingTime, plainText)."
summary: "Values worked out from other fields, like reading time. Never stored."
url: https://mnml-cms.vercel.app/fields/derived-values
---

# Derived values

```ts
import { collection, derive, readingTime } from '@n3wtou/mnml-cms';

posts: collection({
  // …
  derived: {
    readingTime: derive((post) => readingTime(post.content), { after: 'content' }),
    wordy: (post) => post.title.length > 60, // a plain function works too
  },
}),
```

- Run on every read. Never stored.
- Typed from the return type.
- Work in `orderBy` and `filter`.
- Pure functions of one entry. Can't share a field's name.
- Shown read-only in the form. `derive(fn, { after, label })` sets the field to show after (default: end) and the label.
- Rich text helpers: `plainText(doc)`, `readingTime(doc)`.
