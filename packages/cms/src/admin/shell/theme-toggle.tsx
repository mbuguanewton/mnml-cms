'use client';

import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { slotted, useHasSlot } from '../ui/context.js';
import type { ThemeToggleProps } from '../ui/slots.js';
import { useTheme, type Theme } from './theme.js';

export const themeOptions: { value: Theme; label: string; icon: React.ReactNode }[] = [
  { value: 'system', label: 'System', icon: <MonitorIcon /> },
  { value: 'light', label: 'Light', icon: <SunIcon /> },
  { value: 'dark', label: 'Dark', icon: <MoonIcon /> },
];

/** System, Light and Dark side by side, as icon tabs. */
function ThemeToggleBase({ theme, setTheme, compact, className = '' }: ThemeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Theme"
      className={`flex shrink-0 gap-0.5 rounded-[8px] border border-mnml-line bg-mnml-surface p-0.5 ${compact ? 'md:flex-col' : ''} ${className}`}
    >
      {themeOptions.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-label={o.label}
          title={o.label}
          aria-pressed={theme === o.value}
          onClick={() => setTheme(o.value)}
          className={`flex flex-1 cursor-pointer items-center justify-center rounded-[6px] px-2 py-1.5 [&_svg]:size-4 ${theme === o.value ? 'bg-mnml-bg text-mnml-text shadow-sm [:where(.dark)_&]:bg-mnml-line' : 'text-mnml-text-mute hover:text-mnml-text'}`}
        >
          {o.icon}
        </button>
      ))}
    </div>
  );
}

const Slot = slotted('ThemeToggle', ThemeToggleBase);

/** Whether there is anything to toggle: the built-in theme is on, or the site brought its own toggle. */
export function useHasThemeToggle() {
  const { enabled } = useTheme();
  return useHasSlot('ThemeToggle') || enabled;
}

/** The theme toggle: the site's own (the `ThemeToggle` slot of `ui`), else the built-in one. */
export function ThemeToggle(props: Pick<ThemeToggleProps, 'className' | 'labelClassName' | 'compact'>) {
  const { theme, resolved, setTheme } = useTheme();
  return useHasThemeToggle() ? <Slot {...props} theme={theme} resolved={resolved} setTheme={setTheme} /> : null;
}
