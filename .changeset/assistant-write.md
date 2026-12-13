---
'@n3wtou/mnml-cms': minor
---

New `write` option for `assistant()`: the assistant can create entries and change other entries as drafts, with `create_entry` and `update_entry` (the MCP server's tools). Off by default. It never publishes, unpublishes or deletes, and the entry open in the editor still uses `fill_entry`. Saved drafts show as links in the chat. `create_entry` and `update_entry` are now reserved tool names.
