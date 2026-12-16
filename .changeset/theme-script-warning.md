---
'@n3wtou/mnml-cms': patch
---

Fix the React console error "Encountered a script tag while rendering React component" when moving between admin pages. The theme script only runs in the server's HTML, so on the client it is now an inert data block.
