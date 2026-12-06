import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { BUILTIN_THEMES } from '@pnyx/render';
import type { BuiltinThemeName } from '@pnyx/render';
import { createBrowserLint, createNodeFs, createPlaywrightPort } from '../../src/index';
import { renderSource } from '../fixtures/render';

const browser = createPlaywrightPort({ env: process.env });
const lint = createBrowserLint({ browser, fs: createNodeFs() });
afterAll(() => browser.close());

const deckUrl = new URL('../../../../examples/intro-de/deck.md', import.meta.url);
/** 78 characters in 9 words, with umlauts and a long compound: the widest heading the schema allows. */
const LONGEST = 'Überraschende Größenverhältnisse für Verständnis, Übung, Öffnung und Fähigkeiten';
/** The closing slide allows six words only. */
const SHORT = 'Überraschende Größenverhältnisse für Übung und Öffnung';
const ASPECTS = ['16:9', '16:10', '4:3'] as const;

/** The German example with every slide title replaced by the longest allowed one. */
function widest(theme: BuiltinThemeName, aspect: (typeof ASPECTS)[number]) {
  const source = readFileSync(deckUrl, 'utf8')
    .replace(/^theme: .*$/m, `theme: ${theme}`)
    .split('\n---\n')
    .map((part, i) =>
      i === 0
        ? part
        : part.replace(/^title: .*$/m, `title: ${part.includes('::: closing') ? SHORT : LONGEST}`),
    )
    .join('\n---\n');
  return renderSource(source, {}, theme, { aspect });
}

describe('German headings at the limit stay inside the safe area', () => {
  it('uses a title of at most the schema limits', () => {
    expect(LONGEST.length).toBeLessThanOrEqual(80);
    expect(LONGEST.split(' ').length).toBeLessThanOrEqual(10);
  });

  const themes = Object.keys(BUILTIN_THEMES) as BuiltinThemeName[];
  for (const theme of themes) {
    for (const aspect of ASPECTS) {
      it(`${theme} at ${aspect}`, async () => {
        const result = await lint.lintDeck(widest(theme, aspect));
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const bad = result.value.findings.filter(
          (f) => f.code === 'E_LINT_OUTSIDE_SAFE_AREA' || f.code === 'E_LINT_OVERFLOW',
        );
        expect(bad.map((f) => `${f.code} ${f.slide} ${f.measured}`)).toEqual([]);
      }, 60_000);
    }
  }
});
