---
title: "Entry points"
description: "Every import path of @n3wtou/mnml-cms and what it contains."
summary: "What to import from where."
url: https://mnml-cms.vercel.app/entry-points
---

# Entry points

| Import | Contents |
| --- | --- |
| `@n3wtou/mnml-cms` | Schema builders, validation, types, `seoMetadata`. Framework-free. |
| `@n3wtou/mnml-cms/next` | `createCms` (with the MCP server, see [Agents](https://mnml-cms.vercel.app/agents.md)), `neonDatabase`, `drizzleStorage`, `vercelBlobMedia`, `localMedia` |
| `@n3wtou/mnml-cms/proxy` | `adminProxy` |
| `@n3wtou/mnml-cms/rich-text` | `RichText` (server renderer), `collectReferences` |
| `@n3wtou/mnml-cms/editor` | `defineEditor`, `tools` (incl. `tools.node`, `tools.reference`), `nodeAttributes`, `referenceNode`, `collectReferences`, types `RichTextComponents`, `RichTextNodeProps`. Server-safe. |
| `@n3wtou/mnml-cms/table` | `tables`: table extensions and buttons. Server-safe. |
| `@n3wtou/mnml-cms/admin` | UI for extra admin pages (`Button`, `Input`, `Select`, `Checkbox`, `Switch`, `Tooltip`, `useAdmin`), `editorProvider` ([Options](https://mnml-cms.vercel.app/options.md#admin-ui-components)) |
| `@n3wtou/mnml-cms/sync` | Export/import, `mediaImporter`, `markdownToRichText` ([Moving content](https://mnml-cms.vercel.app/moving-content.md)). No Next.js needed. |
| `@n3wtou/mnml-cms/db`, `@n3wtou/mnml-cms/schema` | The Drizzle table, for scripts and drizzle-kit (same export) |
| `@n3wtou/mnml-cms/styles.css` | Admin styles and the `--mnml-*` variables |
