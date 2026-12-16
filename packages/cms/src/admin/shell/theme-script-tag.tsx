'use client';

import { THEME_SCRIPT } from './theme-script.js';

/**
 * Sets the theme class before the page paints. It only has to run in the server's HTML. When React creates it on the
 * client (a soft navigation to the admin) a script would never run and React warns, so there it is a data block.
 */
export function ThemeScript() {
  return (
    <script suppressHydrationWarning type={typeof window === 'undefined' ? undefined : 'application/json'} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
  );
}
