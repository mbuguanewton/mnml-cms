import { describe, expect, it } from 'vite-plus/test';
import { parseTheme, resolveTheme, type Theme } from './theme.js';
import { THEME_SCRIPT } from './theme-script.js';

describe('theme', () => {
  it('reads anything unknown as system, and system follows the OS', () => {
    expect([parseTheme('light'), parseTheme('dark'), parseTheme('banana'), parseTheme(null)]).toEqual(['light', 'dark', 'system', 'system']);
    expect([resolveTheme('system', true), resolveTheme('system', false), resolveTheme('light', true), resolveTheme('dark', false)]).toEqual([
      'dark',
      'light',
      'light',
      'dark',
    ]);
  });

  it('the pre-paint script decides the same as resolveTheme', () => {
    for (const stored of ['light', 'dark', 'system', null] as (Theme | null)[])
      for (const osDark of [true, false]) {
        let dark: boolean | undefined;
        // oxlint-disable-next-line typescript/no-implied-eval -- runs our own static script with fake globals
        new Function('localStorage', 'matchMedia', 'document', THEME_SCRIPT)({ getItem: () => stored }, () => ({ matches: osDark }), {
          documentElement: { classList: { toggle: (_: string, on: boolean) => (dark = on) } },
        });
        expect(dark).toBe(resolveTheme(parseTheme(stored), osDark) === 'dark');
      }
  });
});
