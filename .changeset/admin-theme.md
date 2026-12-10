---
'@n3wtou/mnml-cms': minor
---

The admin has a theme: Light, Dark or System, from three icon tabs at the foot of the sidebar, and a **Preferences** dialog with an Appearance section.

- It is on by default and System follows the OS, so **editors on a dark OS get a dark admin**. The choice is kept in the browser, and `.dark` is put on `<html>` before the page is painted. Add `suppressHydrationWarning` to your `<html>`.
- **If your site puts `.dark` on `<html>` itself** (`next-themes` and the like), set `theme: false` in `createCms()` so the two don't fight.
- Your own toggle: the new `ThemeToggle` slot of `ui`. `useTheme()` and `<ThemeToggle />` are exported from `@n3wtou/mnml-cms/admin`.
