import { describe, expect, it } from 'vite-plus/test';
import type { AssistantTurn } from '../../api.js';
import { groupTurns } from '../../assistant-turns.js';
import { appendTurn, MAX_CHARS, MAX_CHATS, migrateOldTurns, parseStored, rawTurns, removeChat } from './chat-store.js';

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
    data,
  };
};
const turn = (chatId: string, minute: number, question = 'hello', answer = 'hi', page = 'p'): AssistantTurn => ({
  chatId,
  page,
  at: new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString(),
  question,
  answer,
  status: 'done',
});
const chats = (s: ReturnType<typeof memory>) => groupTurns(parseStored(rawTurns(s)));

describe('browser store', () => {
  it('keeps one list, whatever page a turn was asked on', () => {
    const s = memory();
    appendTurn(s, turn('1', 1, 'a', 'hi', 'posts/a'));
    appendTurn(s, turn('1', 2, 'b', 'hi', 'authors/x'));
    appendTurn(s, turn('2', 3, 'c', 'hi', 'site'));
    expect(chats(s).map((c) => c.id)).toEqual(['2', '1']);
    expect(parseStored(rawTurns(s)).map((t) => t.page)).toEqual(['posts/a', 'authors/x', 'site']);
  });

  it('adds the turns of a chat to that chat', () => {
    const s = memory();
    appendTurn(s, turn('1', 1, 'first'));
    appendTurn(s, turn('1', 2, 'second'));
    const [chat] = chats(s);
    expect(chat.messages.map((m) => m.text)).toEqual(['first', 'hi', 'second', 'hi']);
  });

  it('drops the oldest chats past MAX_CHATS, whole', () => {
    const s = memory();
    for (let i = 0; i < MAX_CHATS + 3; i++) appendTurn(s, turn(`c${i}`, i));
    const ids = chats(s).map((c) => c.id);
    expect(ids).toHaveLength(MAX_CHATS);
    expect(ids).not.toContain('c0');
    expect(ids).toContain(`c${MAX_CHATS + 2}`);
  });

  it('stays under the size limit, but keeps the newest chat', () => {
    const s = memory();
    const big = 'x'.repeat(MAX_CHARS / 2 + 1);
    appendTurn(s, turn('a', 1, big));
    appendTurn(s, turn('b', 2, big));
    expect(chats(s).map((c) => c.id)).toEqual(['b']);
  });

  it('removes a chat with all its turns, and the entry when none are left', () => {
    const s = memory();
    appendTurn(s, turn('1', 1));
    appendTurn(s, turn('1', 2));
    appendTurn(s, turn('2', 3));
    removeChat(s, '1');
    expect(chats(s).map((c) => c.id)).toEqual(['2']);
    removeChat(s, '2');
    expect(s.data.size).toBe(0);
  });

  it('survives corrupt or foreign data', () => {
    const s = memory();
    for (const raw of ['not json', '{}', '[1,"x",null]', '[{"chatId":"a"}]']) {
      s.setItem('mnml-assistant-turns', raw);
      expect(parseStored(rawTurns(s))).toEqual([]);
    }
    expect(parseStored(rawTurns(null))).toEqual([]);
  });

  it('does not throw when storage is full or blocked', () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => appendTurn(full, turn('1', 1))).not.toThrow();
    expect(() => removeChat(full, '1')).not.toThrow();
    expect(() => appendTurn(null, turn('1', 1))).not.toThrow();
    expect(() => migrateOldTurns(full)).not.toThrow();
  });
});

describe('migrateOldTurns', () => {
  it('moves the per-page lists of earlier versions into the one list, once', () => {
    const s = memory();
    s.setItem('mnml-assistant-turns:posts/a', JSON.stringify([turn('1', 1, 'old a', 'hi', 'posts/a')]));
    s.setItem('mnml-assistant-turns:site', JSON.stringify([turn('2', 2, 'old site', 'hi', 'site')]));
    s.setItem('unrelated', 'keep');
    appendTurn(s, turn('3', 3, 'new'));
    migrateOldTurns(s);
    expect(chats(s).map((c) => c.id)).toEqual(['3', '2', '1']);
    expect([...s.data.keys()].sort()).toEqual(['mnml-assistant-turns', 'unrelated']);
    migrateOldTurns(s);
    expect(chats(s)).toHaveLength(3);
  });

  it('does nothing without old lists', () => {
    const s = memory();
    migrateOldTurns(s);
    expect(s.data.size).toBe(0);
  });
});
