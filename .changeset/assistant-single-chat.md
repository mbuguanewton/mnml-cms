---
'@n3wtou/mnml-cms': minor
---

The assistant is one chat for the whole admin. Moving to another page keeps the conversation, History lists chats from every page, and opening the panel (or reloading) carries on in the latest chat. The open entry is now an optional attachment: a chip above the box that you can detach, so you can also create entries from any page (with `write`). A fill is never applied to a different form than the one it was asked about.

Browser history from earlier versions (one list per page) is merged into the one list on first use; the browser keeps 30 chats instead of 12 per page. Sites that keep chats in their own database: the panel now reads them with the new optional `store.recent({ request })`, which should return the signed-in editor's recent turns. `store.turns(page)` is no longer called by the panel; until you add `recent`, those sites use browser history.
