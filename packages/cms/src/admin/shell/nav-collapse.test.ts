import { describe, expect, it } from 'vite-plus/test';
import { isCompact, readChoice, writeChoice } from './nav-collapse.js';

const memory = (start?: string) => {
  const data = new Map<string, string>(start ? [['mnml-nav', start]] : []);
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};

describe('sidebar choice', () => {
  it('reads what was saved, and nothing for anything else', () => {
    expect(readChoice(memory('collapsed'))).toBe('collapsed');
    expect(readChoice(memory('expanded'))).toBe('expanded');
    expect(readChoice(memory('banana'))).toBeNull();
    expect(readChoice(memory())).toBeNull();
    expect(readChoice(null)).toBeNull();
  });

  it('survives storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(readChoice(broken)).toBeNull();
    expect(() => writeChoice('collapsed', broken)).not.toThrow();
  });

  it('saves a choice', () => {
    const s = memory();
    writeChoice('collapsed', s);
    expect(readChoice(s)).toBe('collapsed');
  });
});

describe('isCompact', () => {
  it("follows the editor's choice first", () => {
    expect(isCompact('collapsed', false, false)).toBe(true);
    expect(isCompact('expanded', true, true)).toBe(false);
  });

  it('gives way to the assistant only on a tight window', () => {
    expect(isCompact(null, true, true)).toBe(true);
    expect(isCompact(null, true, false)).toBe(false);
    expect(isCompact(null, false, true)).toBe(false);
  });
});
