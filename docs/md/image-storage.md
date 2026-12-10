---
title: "Image storage"
description: "Where uploaded images are stored: local disk in development, Vercel Blob, or your own storage."
summary: "Choose where uploaded images live."
url: https://mnml-cms.vercel.app/image-storage
---

# Image storage

Uploads go through a `MediaStorage` adapter, served at `<apiPath>/media/<key>` (so the store can be private) and cached for a year.

```ts
type MediaStorage = {
  put(file: File, name: string): Promise<string>;
  get(key: string): Promise<{ body: ReadableStream<Uint8Array>; contentType?: string; size?: number } | null>;
  list?(): Promise<{ key: string; size?: number; uploadedAt?: Date }[]>;
  delete?(key: string): Promise<void>;
};
```

| Method | Does |
| --- | --- |
| `put` | Stores the file, returns a unique key |
| `get` | Reads by key |
| `list` | Optional. Adds the Media screen and "Choose from uploads". |
| `delete` | Optional. Adds Delete there. |

## The Media screen

With `list`, you get a **Media** screen and **Choose from uploads** on image fields. It shows which entries use each file, and unused ones. With `delete`, you can delete them.

## Adapters

- `vercelBlobMedia({ prefix = 'cms/', access = 'private', token })`: serves keys under `prefix` only.
- `localMedia({ dir = '.mnml-uploads' })`: disk. Default in `next dev` without `media`. Not for serverless. Gitignore the folder.
- S3, R2, anything else: write your own `put` and `get`.
