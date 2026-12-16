import type { AssistantTurn } from '../../api.js';
import { parseTurns, pruneTurns } from '../../assistant-turns.js';

// The browser's record of the assistant (localStorage): one list of turns, whatever page they were asked on (each turn
// says which). It is the default: a site can keep the record in its own database instead (`store` on `assistant()`).
// Here only the words are kept: the questions, the answers and which fields were filled. The form's values are never
// stored, and nothing leaves the browser.

type Reader = Pick<Storage, 'getItem'>;
type Writer = Pick<Storage, 'setItem' | 'removeItem'>;
type Both = Reader & Writer & Partial<Pick<Storage, 'key' | 'length'>>;

/** Chats kept, and the most characters stored for them. Whole chats go, oldest first. */
export const MAX_CHATS = 30;
export const MAX_CHARS = 150_000;

const KEY = 'mnml-assistant-turns';
/** Before 1.15 each page had its own list under `mnml-assistant-turns:<page>`. */
const OLD = `${KEY}:`;

/** What is stored, as written ('' for none). A string, so React can tell when it changed. */
export function rawTurns(store: Reader | null | undefined): string {
  try {
    return store?.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

/** The turns in `raw` (from `rawTurns`). Anything unreadable (hand-edited, from another version) is skipped. */
export function parseStored(raw: string): AssistantTurn[] {
  try {
    return parseTurns(raw ? JSON.parse(raw) : []);
  } catch {
    return [];
  }
}

const listeners = new Set<() => void>();

/** Calls `onChange` when the record changes: here, or in another tab. For `useSyncExternalStore`. */
export function subscribeChats(onChange: () => void) {
  listeners.add(onChange);
  const other = (e: StorageEvent) => (e.key === null || e.key === KEY ? onChange() : undefined);
  if (typeof window !== 'undefined') window.addEventListener('storage', other);
  return () => {
    listeners.delete(onChange);
    if (typeof window !== 'undefined') window.removeEventListener('storage', other);
  };
}

function write(store: Writer | null | undefined, turns: AssistantTurn[]) {
  try {
    if (turns.length === 0) store?.removeItem(KEY);
    else store?.setItem(KEY, JSON.stringify(turns));
  } catch {
    // A full or blocked storage (private mode) is not an error: the chat just isn't kept.
  }
  listeners.forEach((l) => l());
}

const prune = (turns: AssistantTurn[]) => pruneTurns(turns, { maxChats: MAX_CHATS, maxChars: MAX_CHARS });

/** Adds a turn, then drops the oldest chats past the limits. */
export function appendTurn(store: Both | null | undefined, turn: AssistantTurn) {
  write(store, prune([...parseStored(rawTurns(store)), turn]));
}

/** Removes every turn of a chat. */
export function removeChat(store: Both | null | undefined, chatId: string) {
  write(
    store,
    parseStored(rawTurns(store)).filter((t) => t.chatId !== chatId),
  );
}

/** Moves the per-page lists of earlier versions into the one list, once. A no-op when there are none. */
export function migrateOldTurns(store: Both | null | undefined) {
  try {
    if (!store?.key || store.length === undefined) return;
    const old: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k?.startsWith(OLD)) old.push(k);
    }
    if (old.length === 0) return;
    const turns = [...parseStored(rawTurns(store)), ...old.flatMap((k) => parseStored(store.getItem(k) ?? ''))];
    write(store, prune(turns));
    for (const k of old) store.removeItem(k);
  } catch {
    // Storage is blocked: nothing to move.
  }
}

/** The browser's storage, or null where there is none (a server render, or storage turned off). */
export function browserStore(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
