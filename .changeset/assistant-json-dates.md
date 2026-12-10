---
'@n3wtou/mnml-cms': patch
---

Fix: the assistant failed on questions that made it list or read entries ("What pages do I have?") with an `invalid_union` error ("received Date"). The read tools handed the AI SDK the `createdAt` / `updatedAt` Dates as they came from the database, and the SDK takes only JSON. The tools now return plain JSON, so the same applies to `cms.tools()`.
