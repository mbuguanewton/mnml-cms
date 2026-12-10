// Runs before the page is painted, so a dark admin never flashes light. Same rule as `resolveTheme` in theme.ts; kept
// apart because the server renders it and theme.ts is a client module.
export const THEME_SCRIPT = `try{var t=localStorage.getItem('mnml-theme');document.documentElement.classList.toggle('dark',t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))}catch(e){}`;
