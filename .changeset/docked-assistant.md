---
'@n3wtou/mnml-cms': minor
---

The assistant's panel is now a column of the admin layout instead of a fixed layer, and the sidebar can collapse to icons.

- Fix: on sites whose `<body>` is not the full window, the panel could float away from the edge and cover the page. The panel no longer sets `padding-right` on `<body>`: it sits beside the page and opening it pushes the page over. On a phone it still covers the page.
- The sidebar has a **Collapse** / **Expand** button (icons only, names as tooltips). The choice is remembered in the browser. On windows under 1440px wide it collapses by itself while the assistant is open, until the editor chooses.
- The entry preview pane shows by the room the page has, not by the window width, so it hides when the assistant or the sidebar leaves too little.
