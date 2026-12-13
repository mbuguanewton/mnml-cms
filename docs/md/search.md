---
title: "Search"
description: "Search published content for RAG and agents: cms.search(), your own SearchIndex (Postgres full-text, pgvector, Mongo, Convex, Algolia), the search_content MCP tool, a public route and reindexing."
summary: "Search your content. You bring the index; copy an example to start."
url: https://mnml-cms.vercel.app/search
---

# Search

Search published content from your code, an agent or a RAG pipeline. Off by default.

The package splits each published entry into passages. You store them in your own **index** (Postgres, Mongo, Algolia, Pinecone…). The package ships no index and no embedding code.

## Set up

1. Write a `SearchIndex`, or copy an example below.
2. Pass it to `createCms`:

   ```ts filename="src/mnml/index.ts"
   export const cms = createCms(config, {
     // …
     search: { index: myIndex },
   });
   ```

3. Content already there? Run `cms.search.reindex()` once.

```ts
const hits = await cms.search('how do refunds work', { collections: ['posts'], limit: 5 });
// [{ key, slug, title, url, field, snippet, text, score }]
```

- One hit per entry, best first.
- `text` is the whole passage, for a model. `snippet` is a short piece, for a results page.
- Drafts are never indexed.

## The index

```ts
import type { SearchIndex } from '@n3wtou/mnml-cms/next';

export const myIndex: SearchIndex = {
  // Replace everything stored for this entry.
  async put({ id, key, slug, title, url, chunks }) {
    // id: 'posts/hello' ('settings/' for a singleton). chunks: [{ field, idx, text, hash }]
  },
  // The entry was unpublished or deleted.
  async remove(id) {},
  // The best passages, best first: [{ key, slug, title, url, field, text, score }]
  async query(q, { collections, limit }) {
    return [];
  },
  // Optional: drop every entry whose id is not in `live`.
  async prune(live) {},
};
```

Tips:

- Make `put` one statement or transaction.
- Skip chunks whose `hash` you already have, so you don't embed them again.

## Examples to copy

| For | Files |
| --- | --- |
| Postgres full-text (words, no API key) | [`postgres-search.ts`](https://github.com/mbuguanewton/mnml-cms/blob/main/example/src/mnml/postgres-search.ts), [`search.sql`](https://github.com/mbuguanewton/mnml-cms/blob/main/example/scripts/search.sql) |
| pgvector (words and meaning) | [`pgvector-search.ts`](https://github.com/mbuguanewton/mnml-cms/blob/main/example/src/mnml/pgvector-search.ts), [`search-vectors.sql`](https://github.com/mbuguanewton/mnml-cms/blob/main/example/scripts/search-vectors.sql) |

```ts
search: { index: pgvectorSearch({ url: process.env.DATABASE_URL, embed: geminiEmbed(), model: 'gemini-embedding-001' }) },
```

## Reindex

`cms.search.reindex()` indexes every published entry. Run it after:

- turning search on,
- [moving content](https://mnml-cms.vercel.app/moving-content.md),
- changing your embedding model or index.

It returns `{ entries, chunks, failed }`. Run again to retry failed ones.

In a script, without Next.js:

```ts filename="scripts/reindex.ts"
import { createSearch, drizzleStorage, neonDatabase } from '@n3wtou/mnml-cms/sync';
import config from '../mnml.config';
import { postgresSearch } from '../src/mnml/postgres-search';

const url = process.env.DATABASE_URL;
await createSearch(config, { storage: drizzleStorage(neonDatabase(url)), index: postgresSearch(url) }).reindex();
```

## What gets indexed

Text, textarea, rich text and tags fields, also inside groups, lists and blocks, plus the entry's title. Not numbers, dates, links, images, selects or references.

## Public route

Off by default. It gives anyone the full passage text.

```ts
search: { index: myIndex, route: ['posts', 'pages'] },
```

`GET <apiPath>/search?q=…&collections=posts&limit=10`

- List only collections your site shows. `route: true` opens all of them.
- 30 searches a minute per client, 300 in all, per server. If each search costs money, also limit at your host or CDN.

## For agents

With the [MCP server](https://mnml-cms.vercel.app/agents.md) on, agents get a `search_content` tool.
