'use client';

import { useEffect, useRef } from 'react';
import { XIcon } from 'lucide-react';
import { Button } from '../ui/button.js';
import { useHasSlot } from '../ui/context.js';
import { ThemeToggle, themeOptions } from './theme-toggle.js';
import { useTheme } from './theme.js';

/** The theme as three choices, or the site's own toggle when it brought one. */
function Appearance() {
  const { theme, setTheme } = useTheme();
  if (useHasSlot('ThemeToggle')) return <ThemeToggle />;
  return (
    <fieldset className="grid grid-cols-3 gap-2">
      <legend className="sr-only">Theme</legend>
      {themeOptions.map((o) => (
        <label
          key={o.value}
          className="flex cursor-pointer flex-col items-center gap-1.5 rounded-[8px] border border-mnml-line px-3 py-3 has-[:checked]:border-mnml-primary has-[:checked]:bg-mnml-surface has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-mnml-primary [&_svg]:size-4"
        >
          <input type="radio" name="mnml-theme" value={o.value} checked={theme === o.value} onChange={() => setTheme(o.value)} className="sr-only" />
          {o.icon}
          {o.label}
        </label>
      ))}
    </fieldset>
  );
}

/** The editor's own settings for the admin, one section each. */
export function PreferencesDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  // `close()` before unmounting: that is what gives focus back to the button that opened it.
  const close = () => {
    dialog.current?.close();
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="mnml-preferences-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="w-[min(26rem,calc(100vw-2rem))] rounded-[10px] border border-mnml-line bg-mnml-bg p-0 text-sm text-mnml-text shadow-xl backdrop:bg-black/40 [font-family:ui-sans-serif,system-ui,sans-serif]"
      style={{ margin: 'auto' }}
    >
      <div className="flex items-center justify-between border-b border-mnml-line px-4 py-3">
        <h2 id="mnml-preferences-title" className="text-sm font-semibold">
          Preferences
        </h2>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Close" onClick={close}>
          <XIcon />
        </Button>
      </div>
      <section aria-labelledby="mnml-appearance" className="px-4 py-4">
        <h3 id="mnml-appearance" className="mb-2 text-xs font-medium text-mnml-text-mute">
          Appearance
        </h3>
        <Appearance />
      </section>
    </dialog>
  );
}
