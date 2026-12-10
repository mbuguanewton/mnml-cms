---
title: "mnml-cms"
description: "A small schema-driven CMS that lives inside your Next.js site."
summary: "A small CMS inside your Next.js site: one config file, an admin at /admin, content in your Postgres."
url: https://mnml-cms.vercel.app
---

# mnml-cms

- **One config file** defines your content.
- **The admin** is a route in your app (`/admin`).
- **Entries** live in your Postgres, one JSON table. No migrations when the model changes.

- **AI agents** edit content through the built-in MCP server. Drafts only; an editor approves deletes. ([Agents](https://mnml-cms.vercel.app/agents.md))
- **Docs for agents:** every page is Markdown at its URL plus `.md`, and the MCP `docs` tool links to them. ([Help your AI agent](https://mnml-cms.vercel.app/getting-started.md#help-your-ai-agent))

Needs Next 16+ (App Router), React 19+ and Tailwind v4.

Start: [Getting started](https://mnml-cms.vercel.app/getting-started.md). Full app: [`example/`](https://github.com/mbuguanewton/mnml-cms/tree/main/example).
