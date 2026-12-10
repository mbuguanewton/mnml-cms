---
title: "Activity"
description: "Activity: a log on each entry and singleton of who saved, published or deleted it and when, with the assistant's tools and fills. Kept in your entries table, no setup."
summary: "See who changed each entry and when. Works with no setup."
url: https://mnml-cms.vercel.app/activity
---

# Activity

Open **⋮ → Activity** on an entry or singleton.

- Shows the changed field names. Autosaves close together count as one event.
- Covers editors, [agents](https://mnml-cms.vercel.app/agents.md) and the [assistant](https://mnml-cms.vercel.app/assistant.md). Assistant events also keep the question, the tools used and the values it filled, so treat the log as content.

## Show real names

With the shared password every editor is "Admin". To show names, read your own session:

```ts
createCms(config, {
  actor: async (request) => {
    const user = await getUser(request); // your auth
    return user && { id: user.id, label: user.name };
  },
});
```

## Good to know

- Kept in your entries table. No migration.
- The last 200 events per entry. Deleting an entry keeps its log.
- `db:export` and [sync](https://mnml-cms.vercel.app/moving-content.md) don't copy the log.
- JSON, signed-in editors only: `GET <apiPath>/activity?key=posts&slug=hello`.
