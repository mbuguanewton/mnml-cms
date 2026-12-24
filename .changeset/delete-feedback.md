---
'@n3wtou/mnml-cms': minor
---

Deleting shows progress. The confirmation dialog stays open with a spinner while the request runs (and while the page changes, after deleting an entry), shows an error inside the dialog if it fails, and a toast confirms it. Entry delete, media delete and token revoke now share one `DeleteAction` component. `confirm()` from `useAdmin()` takes two new options, `onConfirm` (async work the dialog waits for; return a message to show as the error) and `pendingLabel`.
