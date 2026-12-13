---
title: "Other ORMs"
description: "Store entries without Drizzle by writing your own EntryStorage (Prisma, Kysely, SQL)."
summary: "Use Prisma or any other database library instead of Drizzle."
url: https://mnml-cms.vercel.app/other-orms
---

# Other ORMs

Not Drizzle? Pass `storage` instead of `database`: five plain queries. The CMS handles caching, sorting and drafts.

```ts
type EntryStorage = {
  readRow(collection: string, slug: string): Promise<{ data: unknown; status: string } | undefined>;
  readRows(collection: string): Promise<{ slug: string; data: unknown; status: string; createdAt: Date; updatedAt: Date }[]>;
  upsert(collection: string, slug: string, data: unknown, status: string): Promise<void>;
  insertIfAbsent(collection: string, slug: string, data: unknown, status: string): Promise<boolean>;
  remove(collection: string, slug: string): Promise<void>;
  readRowsBySlug?(collection: string, slugs: string[]): Promise<{ slug: string; data: unknown; status: string }[]>;
};
```

| Method | Notes |
| --- | --- |
| `upsert` | Set `updatedAt` to now. |
| `insertIfAbsent` | `false` if the slug exists. |
| `readRowsBySlug` | Optional. These slugs' rows, one query, any order. Without it, `getEntries` uses `readRows`. |

## The table

Create it yourself, with these names.

```sql
create table entries (
  id serial primary key,
  collection text not null,
  slug text not null,
  data jsonb not null,
  status text not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entries_collection_slug unique (collection, slug)
);
```

## Example: Prisma

```prisma
model Entry {
  id         Int      @id @default(autoincrement())
  collection String
  slug       String
  data       Json
  status     String   @default("published")
  createdAt  DateTime @default(now()) @map("created_at")
  updatedAt  DateTime @default(now()) @updatedAt @map("updated_at")

  @@unique([collection, slug], name: "entries_collection_slug")
  @@map("entries")
}
```

```ts
const at = (collection: string, slug: string) => ({ entries_collection_slug: { collection, slug } });

const storage: EntryStorage = {
  async readRow(collection, slug) {
    return (await prisma.entry.findUnique({ where: at(collection, slug), select: { data: true, status: true } })) ?? undefined;
  },
  readRows: (collection) =>
    prisma.entry.findMany({ where: { collection }, select: { slug: true, data: true, status: true, createdAt: true, updatedAt: true } }),
  async upsert(collection, slug, data, status) {
    await prisma.entry.upsert({
      where: at(collection, slug),
      create: { collection, slug, data: data as object, status },
      update: { data: data as object, status },
    });
  },
  async insertIfAbsent(collection, slug, data, status) {
    const { count } = await prisma.entry.createMany({ data: [{ collection, slug, data: data as object, status }], skipDuplicates: true });
    return count > 0;
  },
  async remove(collection, slug) {
    await prisma.entry.deleteMany({ where: { collection, slug } });
  },
  readRowsBySlug: (collection, slugs) =>
    prisma.entry.findMany({ where: { collection, slug: { in: slugs } }, select: { slug: true, data: true, status: true } }),
};
```

`drizzle-orm` is still a peer dependency: install it anyway.
