---
title: "Changing fields"
description: "What happens when you change a field in mnml.config.ts and entries already hold content: the admin shows the old value beside the new field, and readers return an empty value."
summary: "Changed a field that has content? The admin shows the old value and nothing is lost."
url: https://mnml-cms.vercel.app/changing-fields
---

# Changing fields

Entries outlive the config. Change a field (rich text to text, a `select` option removed, text to date) and saved entries still hold values of the old kind.

## In the admin

Open the entry. A field whose stored value no longer fits shows a card with the old value:

- **Use this**: puts the suggested value in the field. You can edit it first. The card says what is lost.
- **Remove**: drops the old value.

Nothing is saved, and Publish is off, until every card is settled. The database keeps the old value until you save.

## What Use this can convert

| Stored | New field | Becomes |
| --- | --- | --- |
| Rich text | `text`, `textarea` | Plain text. Blank line between blocks. `text` joins them on one line. |
| Text | `richtext` | A paragraph for each line |
| Text, number | `number` | The number (`"1,250"` is 1250) |
| `yes` `no` `true` `false` `1` `0` `on` `off` | `boolean` | `true` or `false` |
| Text | `select` | The option with that value or label, ignoring case |
| Text, number (milliseconds) | `date`, `datetime` | The date, or the UTC time |
| Text | `url` | A link (`example.com` gets `https://`) |
| Text with commas, `;` or lines | `tags`, `references` | A list |
| Text, number | `reference` | That text, if it is one word |

Everything else has no suggestion: `image`, `array`, `group`, `blocks`, objects. Use Remove.

## On the site

A value that doesn't fit its field reads as empty, so it can't break a page. `next dev` logs a warning. Stored data only changes when someone saves in the admin.

To migrate on purpose, write a script with `@n3wtou/mnml-cms/sync` ([Moving content](https://mnml-cms.vercel.app/moving-content.md)).
