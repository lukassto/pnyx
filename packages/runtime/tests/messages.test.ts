import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fill, uiMessages } from '../src/messages';
import { en } from '../src/messages/en';

const dashes = new RegExp(`${String.fromCharCode(0x2014)}|\\s${String.fromCharCode(0x2013)}\\s`);

describe('messages', () => {
  it('has the same keys in en, de and ru and none is empty', () => {
    const keys = Object.keys(en).sort();
    for (const lang of ['de', 'ru']) {
      const cat = uiMessages(lang);
      expect(Object.keys(cat).sort()).toEqual(keys);
      for (const v of Object.values(cat)) expect(v.trim()).not.toBe('');
    }
  });
  it('keeps placeholders identical across languages', () => {
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
    for (const [k, v] of Object.entries(en)) {
      expect(holes(uiMessages('de')[k as keyof typeof en]), k).toBe(holes(v));
      expect(holes(uiMessages('ru')[k as keyof typeof en]), k).toBe(holes(v));
    }
  });
  it('contains no em dashes or spaced en dashes', () => {
    for (const lang of ['en', 'de', 'ru'])
      for (const v of Object.values(uiMessages(lang))) expect(v).not.toMatch(dashes);
  });
  it('falls back to English and resolves regional codes', () => {
    expect(uiMessages('fr')['help.close']).toBe('Close');
    expect(uiMessages('de-AT')['help.close']).toBe('Schließen');
    expect(fill('a {x} {y}', { x: 1 })).toBe('a 1 {y}');
  });
  it('defines every key the source asks for', () => {
    const used = new Set<string>();
    const walk = (dir: string): void => {
      for (const f of readdirSync(dir, { withFileTypes: true })) {
        if (f.isDirectory()) walk(join(dir, f.name));
        else if (f.name.endsWith('.ts') && !dir.includes('messages')) {
          for (const m of readFileSync(join(dir, f.name), 'utf8').matchAll(/\bt\(\s*'([\w.]+)'/g))
            used.add(m[1]!);
          for (const m of readFileSync(join(dir, f.name), 'utf8').matchAll(
            /'((?:key|tool|help)\.\w+)'/g,
          ))
            used.add(m[1]!);
        }
      }
    };
    walk(join(import.meta.dirname, '../src'));
    for (const k of used) expect(Object.keys(en), k).toContain(k);
  });
});
