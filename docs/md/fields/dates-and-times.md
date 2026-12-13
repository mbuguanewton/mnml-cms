---
title: "Dates and times"
description: "The date and datetime fields: storage, time zones, sorting and the admin date picker."
summary: "`date` is a day. `datetime` is a moment, stored in UTC."
url: https://mnml-cms.vercel.app/fields/dates-and-times
---

# Dates and times

| Field | Stores |
| --- | --- |
| `date` | A day (`YYYY-MM-DD`), no time zone |
| `datetime` | A moment in UTC, one format: `2026-11-18T14:30:00.000Z` |

## `datetime`

- Edited in the editor's own time zone, stored in UTC.
- Sorts by time with `listEntries({ orderBy })`.
- API values need `Z` or an offset (`2026-11-18T17:30+03:00`).
- `showIf` can test a value or `{ empty: true }`, not `gt` or `lt`.
- Your own picker: the `DatePicker` slot ([Custom admin UI](https://mnml-cms.vercel.app/custom-admin-ui.md)).

On your site, pick the display time zone. The server's is usually UTC.

```ts
new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/London' }).format(new Date(post.publishedAt));
```
