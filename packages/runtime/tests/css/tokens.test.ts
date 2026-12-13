import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const dir = fileURLToPath(new URL('../../css', import.meta.url));
const read = (name: string): string => readFileSync(join(dir, name), 'utf8');
const sheets = readdirSync(dir).filter((n) => n.endsWith('.css') && n !== 'tokens.css');
const tokens = read('tokens.css');

/** The custom properties declared in the block that starts with `selector`. */
function declared(selector: string): string[] {
  const start = tokens.indexOf(selector);
  const body = tokens.slice(tokens.indexOf('{', start) + 1, tokens.indexOf('}', start));
  return [...body.matchAll(/^\s*(--pnx-chrome-[\w-]+):/gm)].map((m) => m[1] ?? '');
}

describe('chrome colour tokens', () => {
  it('give every scheme the same tokens, so a scheme is values only', () => {
    const auto = declared(':root {\n  --pnx-chrome-bg').sort();
    expect(auto.length).toBeGreaterThan(10);
    expect(declared(':root:not([data-pnx-chrome]) {').sort()).toEqual(auto);
    for (const scheme of ['light', 'dark'])
      expect(declared(`html[data-pnx-chrome='${scheme}']`).sort()).toEqual(auto);
  });

  it('set color-scheme for the forced schemes and the skins only, so auto keeps following the deck', () => {
    expect(tokens).toContain("html[data-pnx-chrome='light']");
    expect(tokens.match(/color-scheme: (light|dark);/g)).toHaveLength(4);
  });
  it('give every skin the full set of scheme tokens', () => {
    const auto = declared(':root {\n  --pnx-chrome-bg').sort();
    for (const skin of ['studio', 'contrast'])
      expect(declared(`html[data-pnx-skin='${skin}']`).sort()).toEqual(auto);
  });

  it('declare every token that a stylesheet uses', () => {
    const all = [tokens, ...sheets.map(read)].join('\n');
    const known = new Set([...all.matchAll(/^\s*(--pnx-chrome-[\w-]+):/gm)].map((m) => m[1]));
    for (const name of sheets) {
      for (const [, token] of read(name).matchAll(/var\((--pnx-chrome-[\w-]+)/g))
        expect(known, `${name} uses ${token}`).toContain(token);
    }
  });

  it('keep colour literals out of the component stylesheets', () => {
    // ui-tokens.css is generated from config/theme.yaml like tokens.css; oklch() built from tokens is a derived colour.
    for (const name of sheets.filter((n) => n !== 'ui-tokens.css'))
      expect(read(name), name).not.toMatch(
        /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\((?!\s*(?:from\s+)?var\()/i,
      );
  });
});
