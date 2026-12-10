---
title: "Agents (MCP)"
description: "Let AI agents (Claude Code, Cursor, Zed) manage content through the built-in MCP server, with scoped tokens, drafts and editor approval."
summary: "Make a token, turn on `mcp`, and connect Claude Code, Cursor or Zed. Agents write drafts only."
url: https://mnml-cms.vercel.app/agents
---

# Agents (MCP)

Let AI agents (Claude Code, Cursor, Zed) edit your content. The CMS has a built-in MCP server.

- Agents write drafts. Nothing goes live without `publish`.
- Deleting or discarding needs an editor's approval.
- Each token has scopes.

## Set up

1. Make a token (32+ characters):

   ```sh
   openssl rand -hex 32
   ```

2. Add it to `.env.local`, and to your host's settings:

   ```sh
   MNML_AGENT_TOKEN=…
   ```

3. Turn on the server:

   ```ts filename="src/mnml/index.ts"
   export const cms = createCms(config, {
     // …
     mcp: {
       tokens: [{ name: 'claude', token: process.env.MNML_AGENT_TOKEN, scopes: ['read', 'draft'] }],
     },
   });
   ```

Done. The server is at `<apiPath>/mcp`, e.g. `https://your-site.com/api/mnml/mcp`. With no token the route is a 404. A token under 32 characters is ignored.

## Connect an agent

Locally, use `http://localhost:3000/api/mnml/mcp`.

### Claude Code

```sh
claude mcp add --transport http mnml https://your-site.com/api/mnml/mcp --header "Authorization: Bearer $MNML_AGENT_TOKEN"
```

Or commit `.mcp.json` for the team. The token stays in each person's env:

```json
{
  "mcpServers": {
    "mnml": {
      "type": "http",
      "url": "https://your-site.com/api/mnml/mcp",
      "headers": { "Authorization": "Bearer ${MNML_AGENT_TOKEN}" }
    }
  }
}
```

### Zed

In `settings.json`:

```json
"context_servers": {
  "mnml": {
    "url": "https://your-site.com/api/mnml/mcp",
    "headers": { "Authorization": "Bearer <token>" }
  }
}
```

### Cursor

In `~/.cursor/mcp.json`. Keep it out of git:

```json
{
  "mcpServers": {
    "mnml": {
      "url": "https://your-site.com/api/mnml/mcp",
      "headers": { "Authorization": "Bearer <token>" }
    }
  }
}
```

Claude.ai and the Claude apps' connectors don't work yet: they need OAuth.

## Tokens

One token per agent or person, so you can revoke each alone.

| Option | |
| --- | --- |
| `token` | The secret, from env. |
| `name` | Shown in `onChange` and approvals. Default `'agent'`. |
| `scopes` | Default `['read', 'draft']`. |
| `collections` | Only these keys, e.g. `['posts']`. Default all. |

### Tokens from the admin

```ts
mcp: { adminTokens: true },
```

Editors get **Agent access** in the sidebar to make and **Revoke** tokens. A new token shows **once**. Tokens from your config are removed in the config, then redeploy.

## Scopes

| Scope | Can | Tools |
| --- | --- | --- |
| `read` | Read schema and entries, drafts too | `get_schema`, `list_entries`, `get_entry`, `search`, `search_content`, `validate_entry`, `diff_entry`, `get_preview_url` |
| `draft` | Create, save drafts, import images | `create_entry`, `update_entry`, `upload_media_from_url` |
| `publish` | Go live or offline, ask to discard | `publish`, `unpublish`, `discard_draft` |
| `delete` | Ask to delete | `delete_entry` |

- Scopes don't include each other. List each one.
- A singleton without `drafts: true` goes live on save, so `update_entry` on it needs `publish` too.
- `search_content` needs [`search`](https://mnml-cms.vercel.app/search.md).

## Writing content

- Rich text can be Markdown. Tables, raw HTML, references and your own nodes need Tiptap JSON.
- Read with `richText: 'markdown'` for shorter output. If the result says `lossy: true`, don't write it back.
- Unknown field names fail.
- `get_preview_url` opens the draft on your site, for signed-in editors.

## Approval

`delete_entry` and `discard_draft` only ask. The agent gets `awaiting_approval` and a link. The editor presses **Approve** or **Reject** on the entry page.

## Security

- Never commit tokens.
- Give the fewest scopes. `['read', 'draft']` can't change the live site.
