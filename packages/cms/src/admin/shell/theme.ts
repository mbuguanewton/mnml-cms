'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useAdmin } from './context.js';

export type Theme = 'light' | 'dark' | 'system';

const KEY = 'mnml-theme';
const DARK = '(prefers-color-scheme: dark)';

export const parseTheme = (v: unknown): Theme => (v === 'light' || v === 'dark' ? v : 'system');
export const resolveTheme = (theme: Theme, osDark: boolean) => (theme === 'system' ? (osDark ? 'dark' : 'light') : theme);

function readTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(KEY));
  } catch {
    return 'system';
  }
}

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  // Another tab, or the OS switching between light and dark.
  const os = window.matchMedia(DARK);
  window.addEventListener('storage', cb);
  os.addEventListener('change', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', cb);
    os.removeEventListener('change', cb);
  };
};

function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode or a full disk: nothing to remember it in.
  }
  for (const l of listeners) l();
}

/**
 * The admin's theme: the editor's choice, what it comes out as, and how to change it. Puts `.dark` on `<html>`, which
 * the `--mnml-*` tokens key on. With `theme: false` on createCms it does neither: the site handles `.dark` itself.
 */
export function useTheme() {
  const { theme: enabled = true } = useAdmin();
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'system' as const);
  const osDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DARK).matches,
    () => false,
  );
  useEffect(() => {
    // Read again: during hydration `theme` and `osDark` still hold the server's values.
    if (enabled) document.documentElement.classList.toggle('dark', resolveTheme(readTheme(), window.matchMedia(DARK).matches) === 'dark');
  }, [enabled, theme, osDark]);
  return { theme, resolved: resolveTheme(theme, osDark), setTheme, enabled };
}
