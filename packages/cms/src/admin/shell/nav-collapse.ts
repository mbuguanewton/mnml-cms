import { useSyncExternalStore } from 'react';

/** The editor's choice for the sidebar: explicitly icons only or full, or none (it follows the room there is). */
export type NavChoice = 'collapsed' | 'expanded' | null;

const KEY = 'mnml-nav';
/** Under this window width the sidebar gives way while the assistant is open: a full sidebar and the panel leave a form too little room. */
export const TIGHT = '(max-width: 1439px)';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const browserStore = (): Store | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export function readChoice(storage: Pick<Storage, 'getItem'> | null = browserStore()): NavChoice {
  try {
    const v = storage?.getItem(KEY);
    return v === 'collapsed' || v === 'expanded' ? v : null;
  } catch {
    return null;
  }
}

/** Whether the sidebar shows icons only: the editor's choice, else collapsed while the assistant takes room on a tight window. */
export const isCompact = (choice: NavChoice, assistantOpen: boolean, tight: boolean) => (choice ? choice === 'collapsed' : assistantOpen && tight);

const listeners = new Set<() => void>();
export function writeChoice(choice: Exclude<NavChoice, null>, storage: Store | null = browserStore()) {
  try {
    storage?.setItem(KEY, choice);
  } catch {
    // Private mode or a full disk: the choice lasts until the page closes.
  }
  memory = choice;
  for (const l of listeners) l();
}

/** What this page load chose, for when storage can't keep it. */
let memory: NavChoice = null;
const current = (): NavChoice => readChoice() ?? memory;
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  // Another tab changed it.
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
};

const subscribeTight = (cb: () => void) => {
  const m = window.matchMedia(TIGHT);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

/** `[compact, toggle]`: icons only or not, and a function that flips it (and remembers the choice). */
export function useNavCompact(assistantOpen: boolean): [boolean, () => void] {
  // The server renders the full sidebar; the saved choice applies once the page is in the browser.
  const choice = useSyncExternalStore(subscribe, current, () => null);
  const tight = useSyncExternalStore(
    subscribeTight,
    () => window.matchMedia(TIGHT).matches,
    () => false,
  );
  const compact = isCompact(choice, assistantOpen, tight);
  return [compact, () => writeChoice(compact ? 'expanded' : 'collapsed')];
}
