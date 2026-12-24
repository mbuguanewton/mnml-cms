---
'@n3wtou/mnml-cms': minor
---

The assistant's "Draft created" card now shows the tools it ran and a "View draft" button. The `saved` event of `<apiPath>/ai/chat` carries a new `tools` array (the tool names called so far in the answer).

The draft card stays in the chat: drafts the assistant saved are recorded on the turn (`saved` on `AssistantTurn`), so reopening a chat from the History menu or a site's `store` shows the cards again instead of only the text.

The card also shows where the entry stands now (draft, published, or published with unpublished changes) and adds a "View entry" button once it is live. It looks again whenever the window gets focus. New admin route: `GET <apiPath>/entry-status?key=&slug=`.
