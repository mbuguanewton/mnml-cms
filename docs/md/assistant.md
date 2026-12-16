---
title: "Assistant"
description: "The admin assistant: a chat panel that knows the open page, answers questions from your content and fills fields for the editor to review. Set up with one line through the Vercel AI Gateway or any AI SDK model, with your own tools."
summary: "A chat panel in the admin that answers questions and fills fields. Install `ai` and pick a model."
url: https://mnml-cms.vercel.app/assistant
---

# Assistant

Off by default. Opens from the button at the bottom right.

- Editors ask about the content: "Which posts mention refunds?"
- Editors ask it to write: "Suggest a better title". The text goes into the form as an unsaved edit. They keep it, change it or press **Undo**.
- It cannot save, publish or delete, unless you turn on [`write`](#let-it-save-drafts). Even then it only saves drafts.

## Turn it on

```sh
npm i ai
```

```ts filename="src/mnml/index.ts"
import { assistant } from '@n3wtou/mnml-cms/ai';

export const cms = createCms(config, {
  // …
  ai: assistant({ model: 'anthropic/claude-sonnet-5-5' }),
});
```

Set `AI_GATEWAY_API_KEY` in `.env.local`. On Vercel no key is needed.

For answers by meaning, turn on [search](https://mnml-cms.vercel.app/search.md) too.

## Model

`model` is an [AI Gateway](https://vercel.com/ai-gateway/models) id (`provider/model`), or any [AI SDK](https://ai-sdk.dev/providers) model:

```ts
import { google } from '@ai-sdk/google'; // npm i @ai-sdk/google, set GOOGLE_GENERATIVE_AI_API_KEY

ai: assistant({ model: google('gemini-2.5-flash') }),
```

## Options

| Option | |
| --- | --- |
| `model` | Required. |
| `name` | Name of the panel and button. Default `Assistant`. Up to 40 characters. |
| `tone` | How it writes, in your words: "Formal, British spelling". Up to 300 characters. |
| `tools` | Your own tools. |
| `write` | Let it create entries and change other entries, as drafts. Default `false`. |
| `maxSteps` | Most model turns for one question. Default 6. |
| `store` | Keeps every question in your database. |

## Let it save drafts

```ts
ai: assistant({ model: 'anthropic/claude-sonnet-5-5', write: true }),
```

- Adds `create_entry` and `update_entry`, the same tools as the [MCP server](https://mnml-cms.vercel.app/agents.md).
- Drafts only. A published entry stays live: the edit waits as pending changes, and **Discard changes** removes it.
- It never publishes, unpublishes or deletes. Editors do that.
- The entry the editor has open still uses `fill_entry`: unsaved edits in the form.
- A link to each saved draft shows in the chat. Saves show in the entry's [Activity](https://mnml-cms.vercel.app/activity.md).
- Content can contain text that tries to give it orders. Keep `write` off for sites where editors read untrusted content.

## Your own tools

Make them with `tool()` from `ai`:

```ts
import { tool } from 'ai';
import { z } from 'zod';

ai: assistant({
  model: 'anthropic/claude-sonnet-5-5',
  tools: {
    productPrice: tool({
      description: 'Current price of a product from our shop API',
      inputSchema: z.object({ sku: z.string() }),
      execute: async ({ sku }) => (await fetch(`https://shop.example.com/api/${sku}`)).json(),
    }),
  },
}),
```

- Tools run on your server and can do anything your code does. Keep them to reading.
- For tools on some pages only, pass a function: `({ page }) => (page.key === 'posts' ? { productPrice } : {})`.
- Don't reuse a built-in name: `get_schema`, `list_entries`, `get_entry`, `search`, `search_content`, `create_entry`, `update_entry`, `fill_field`, `fill_entry`.
- Using `cms` inside a tool? Write the `execute` return type.

## CMS tools in your own code

`cms.tools()` gives read tools in AI SDK format, for your own agent or chatbot:

```ts
const result = streamText({ model, tools: cms.tools(), prompt: 'Which posts talk about refunds?' });
```

- Published content only. Safe for a public chatbot.
- `cms.tools({ collections: ['posts'] })` limits what they see.
- `cms.tools({ drafts: true })` adds drafts. Signed-in editors only.

## Chat history

One chat follows the editor through the admin. Moving to another page keeps it, and opening the panel (or reloading) carries on in the latest chat.

- The open entry is an attachment: a chip above the box (`Post title ✕`). With it attached the assistant sees the form and can fill it. Click it to detach: the assistant then answers from the whole site, and can create entries if `write` is on. Opening another entry attaches that one.
- **New chat** starts an empty one. **History** lists earlier chats from every page.
- Chats stay in the editor's browser: the last 30. They stay after sign-out, so clear site data on a shared computer.

## Keeping a record

To keep questions, answers and costs in your database, add a `store`:

```ts
ai: assistant({
  model: 'anthropic/claude-sonnet-5-5',
  store: {
    // Required. Add one row per question.
    async record(turn, { request }) {
      await db.insert(assistantTurns).values({ ...turn, by: (await sessionOf(request))?.user.id });
    },
    // Optional. The panel reads the editor's chats from your table instead of the browser.
    async recent({ request }) {
      const user = (await sessionOf(request))?.user.id;
      return db.select().from(assistantTurns).where(eq(assistantTurns.by, user)).orderBy(desc(assistantTurns.at)).limit(300);
    },
  },
}),
```

- A turn has `chatId`, `page`, `at`, `question`, `answer`, `status`, `tools`, `fills`, `model`, `usage`, `durationMs`.
- `fills` holds your content. Set how long you keep it.
- `recent` runs for the signed-in editor: filter by your own session, so one editor never loads another's chats. Use parameterised queries.
- Older sites with `turns(page)`: the panel no longer calls it. Add `recent` to keep chats in your database; until then it uses the browser.

Postgres example to copy: [`postgres-assistant-store.ts`](https://github.com/mbuguanewton/mnml-cms/blob/main/example/src/mnml/postgres-assistant-store.ts) and its table, [`assistant.sql`](https://github.com/mbuguanewton/mnml-cms/blob/main/example/scripts/assistant.sql).

## Limits

- Signed-in editors only.
- 20 questions a minute per client. For a spend cap, use your provider's or the AI Gateway's budgets.
- Replies are Markdown. For tables or code highlighting, use your own [renderer](https://mnml-cms.vercel.app/custom-admin-ui.md#another-markdown-renderer).
