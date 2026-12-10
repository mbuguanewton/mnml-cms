---
title: "Reading content"
description: "Read content on your pages: getSingleton, listEntries, getEntry, getEntries, listSlugs, RichText and live preview."
summary: "Get content on your pages, keep them static, cache reads."
url: https://mnml-cms.vercel.app/reading-content
---

# Reading content

```tsx
import { cms } from '@/mnml';
import { RichText } from '@n3wtou/mnml-cms/rich-text';

const settings = await cms.getSingleton('settings');
const posts = await cms.listEntries('posts'); // [{ slug, entry, status, createdAt, updatedAt }]
const latest = await cms.listEntries('posts', { orderBy: 'date', order: 'desc', limit: 3 });
const post = await cms.getEntry('posts', slug);
const related = await cms.getEntries('posts', post.related); // [{ slug, entry }]
export const generateStaticParams = async () => (await cms.listSlugs('posts')).map((slug) => ({ slug }));

<RichText content={post.content} className="prose" />
```

Every result is typed from your config.

## A list page and a post page

```tsx
// app/(site)/blog/page.tsx
const posts = await cms.listEntries('posts', { orderBy: 'date', order: 'desc', limit: 10 });
posts.map(({ slug, entry }) => <Link key={slug} href={`/blog/${slug}`}>{entry.title}</Link>);
```

```tsx
// app/(site)/blog/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { RichText } from '@n3wtou/mnml-cms/rich-text';
import { seoMetadata } from '@n3wtou/mnml-cms';
import { cms } from '@/mnml';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const post = await cms.getEntry('posts', (await params).slug);
  return post ? seoMetadata(post.seo, { title: post.title }) : {};
}

export default async function Page({ params }: Props) {
  const post = await cms.getEntry('posts', (await params).slug);
  if (!post) notFound();
  return (
    <article>
      <h1>{post.title}</h1>
      {post.cover && <img src={post.cover.url} alt={post.cover.alt} />}
      <RichText content={post.content} />
    </article>
  );
}
```

## Static rendering

Pages that read the CMS render static. Reads only touch `cookies()` and `headers()` in Draft Mode, so visitors get the cached page. Same for `<cms.PreviewBanner />`.

To go static:

- Don't set `export const dynamic = 'force-dynamic'`.
- Have `DATABASE_URL` at build time. No database at build? Keep `force-dynamic` on pages reading the CMS.
- Optional: prebuild dynamic routes. Without it a route renders on its first visit, then is cached.

```tsx
export const generateStaticParams = async () => (await cms.listSlugs('posts')).map((slug) => ({ slug }));
```

What to know:

- **Edits go live.** Each save or delete revalidates the whole site. Narrow it with the `revalidate` option.
- **Keep `dynamicParams` at its default**, or drafts 404 in preview.
- **Keep request APIs off public pages.** `cms.isAdmin()`, `cookies()`, `headers()` and `searchParams` make a page dynamic.

## Caching

Out of the box, a read is de-duplicated within one request only. Every request that reads content queries the database. Turn on `cache` (recommended) to keep published reads between requests:

```ts
createCms(config, { cache: true }); // or { revalidate: 600 }
```

- Saving, publishing or deleting drops the cache, so edits show at once.
- `revalidate` (default 3600 seconds) is how long a read lives. Content written outside the CMS (`db:import`, `sync`, SQL) shows up after it.
- Draft Mode, `all: true` and the admin always read fresh.
- Next caches up to about 2 MB per read. On huge collections use `limit` or `getEntries`.
- On an app with `cacheComponents` on, test first.

## Stale values

A stored value that no longer fits its field (the config changed since it was saved) reads as the field's empty value, so a page never gets a value of the wrong kind. `next dev` logs a warning for each one. Editors settle it in the admin ([Changing fields](https://mnml-cms.vercel.app/changing-fields.md)).

## `listEntries` options

| Option | Value |
| --- | --- |
| `orderBy` | Field, derived value, `'slug'`, `'createdAt'`, `'updatedAt'`. Default `'slug'`. Empties last. |
| `order` | `'asc'` or `'desc'` |
| `filter` | `(entry) => boolean` |
| `limit`, `offset` | Numbers |

Items have `createdAt` / `updatedAt` (`Date`; `null` for a never-saved draft in preview).

## `getEntries`

`getEntries(collection, slugs)`: several entries, one query. For `references` fields. Published only, in `slugs` order. Skips missing, unpublished and repeated slugs.

## Live preview

Render `<cms.PreviewBanner />` in your site layout. Only previewing editors see it.
