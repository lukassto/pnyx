// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createDraftStore } from '../../src/edit/edit-draft';
import { createEditControls, statusText } from '../../src/edit/edit-controls';
import { uiMessages } from '../../src/messages';
import type { KeyValueStore } from '../../src/types';

const en = uiMessages('en');
const t = (key: keyof typeof en, vars?: Record<string, string | number>): string =>
  vars ? en[key].replace(/\{(\w+)\}/g, (_m, k: string) => String(vars[k] ?? '')) : en[key];

function memory(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe('createDraftStore', () => {
  it('keeps a draft per slide and forgets it on null', () => {
    const store = createDraftStore(memory(), 'deck');
    store.set('a', 'text');
    expect(store.get('a')).toBe('text');
    expect(store.get('b')).toBeNull();
    store.set('a', null);
    expect(store.get('a')).toBeNull();
  });
  it('keeps drafts of two decks apart', () => {
    const mem = memory();
    createDraftStore(mem, 'one').set('a', 'x');
    expect(createDraftStore(mem, 'two').get('a')).toBeNull();
  });
  it('works without storage and with storage that throws', () => {
    expect(createDraftStore(null, 'd').get('a')).toBeNull();
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createDraftStore(broken, 'd');
    expect(() => store.set('a', 'x')).not.toThrow();
    expect(store.get('a')).toBeNull();
  });
});

describe('edit controls', () => {
  it('builds the four elements, with retry hidden', () => {
    const c = createEditControls(document, t as never);
    expect(c.area.tagName).toBe('TEXTAREA');
    expect(c.retry.hidden).toBe(true);
    expect(c.toggle.getAttribute('aria-pressed')).toBe('false');
    expect(c.status.getAttribute('role')).toBe('status');
  });
  it('words each queue state', () => {
    const at = new Date(2026, 0, 1, 9, 5).getTime();
    const say = (s: Parameters<typeof statusText>[1]): string => statusText(t as never, s, at);
    expect(say('idle')).toBe('');
    expect(say('dirty')).toBe(en['edit.saving']);
    expect(say('saving')).toBe(en['edit.saving']);
    expect(say('saved')).toContain('09:05');
    expect(say('failed')).toBe(en['edit.failed']);
    expect(say('conflict')).toBe(en['edit.conflict']);
  });
});
