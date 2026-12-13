import { readFileSync } from 'node:fs';
import { RENDER_VERSION } from '../../src/config/version';
import type { RenderOptions } from '../../src/types';
import { SLIDE_TYPES } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { MARK_DEFAULTS as M, RENDER_DEFAULTS } from '../../src/config/defaults';
import { renderDeck } from '../../src/output/render';
import { BUILTIN_THEMES } from '../../src/theme/builtin/index';
import type { BuiltinThemeName } from '../../src/theme/builtin/index';
import {
  STARTER,
  deckWith,
  fileOf,
  mustRender,
  mustTheme,
  slideOf,
  STARTER_ASSETS,
} from '../fixtures/deck';
import { deckOf, HEAD } from '../extend/fixtures';

const count = (text: string): number => text.split('<div class="pnx-watermark"').length - 1;
const run = (options: RenderOptions) =>
  renderDeck({ deck: STARTER, theme: mustTheme('cyan-mint'), options, assets: STARTER_ASSETS });

describe('the pnyx mark', () => {
  it('is on every slide type by default, with no link and a label', () => {
    for (const type of SLIDE_TYPES) {
      const page = fileOf(mustRender(deckWith([slideOf(type)])), 'index.html');
      expect(count(page), type).toBe(1);
    }
    const page = fileOf(mustRender(STARTER), 'index.html');
    expect(count(page)).toBe(STARTER.slides.length);
    expect(page).toContain('aria-label="Made with pnyx"');
    expect(page).toContain('title="Made with pnyx"');
    const mark = /<div class="pnx-watermark"[\s\S]*?<\/div>/.exec(page)?.[0] ?? '';
    expect(mark).not.toMatch(/<a[\s>]|href=/);
  });

  it('is in notes.html, single-file and multi-file output, and survives print mode', () => {
    for (const options of [{}, { singleFile: true }, { print: true }]) {
      const out = mustRender(STARTER, 'cyan-mint', options);
      expect(count(fileOf(out, 'index.html')), JSON.stringify(options)).toBe(STARTER.slides.length);
      expect(count(fileOf(out, 'notes.html'))).toBe(STARTER.slides.length);
    }
    const css = fileOf(mustRender(STARTER), 'assets/deck.css');
    expect(css).not.toMatch(/pnx-watermark|data-pnx-watermark/);
    expect(css).toContain('@media print');
  });

  it('puts a localized label on the mark', () => {
    const page = fileOf(mustRender(deckWith(STARTER.slides, { lang: 'de' })), 'index.html');
    expect(page).toContain('aria-label="Erstellt mit pnyx"');
  });

  it('sits in the bottom right corner', () => {
    const page = fileOf(mustRender(STARTER), 'index.html');
    expect(page).toContain(`data-corner="${M.corner}"`);
  });

  it('stays inside the safe margin in every corner, aspect and theme', () => {
    const { top, bottom, footer } = RENDER_DEFAULTS.stage.safe;
    // The logo and the word sit side by side, so the taller of the two sets the height.
    const height = Math.max(M.logoHeight, M.fontSize);
    expect(M.offset.top + height).toBeLessThanOrEqual(top);
    expect(M.offset.bottom + height).toBeLessThanOrEqual(bottom + footer / 2);
    for (const name of Object.keys(BUILTIN_THEMES) as BuiltinThemeName[])
      for (const aspect of ['16:9', '16:10', '4:3'] as const)
        expect(count(fileOf(mustRender(STARTER, name, { aspect }), 'index.html'))).toBe(
          STARTER.slides.length,
        );
  });

  it('writes every critical declaration inline and important, so a stylesheet cannot override it', () => {
    const mark =
      /<div class="pnx-watermark"[\s\S]*?<\/div>/.exec(
        fileOf(mustRender(STARTER), 'index.html'),
      )?.[0] ?? '';
    for (const rule of [
      'display:flex',
      'visibility:visible',
      `opacity:${M.opacity}`,
      'position:absolute',
      'transform:none',
      'clip-path:none',
    ])
      expect(mark).toContain(`${rule}!important`);
  });

  it('grows with the canvas on a fill stage and stays unobtrusive', () => {
    const mark =
      /<div class="pnx-watermark"[\s\S]*?<\/div>/.exec(
        fileOf(mustRender(STARTER), 'index.html'),
      )?.[0] ?? '';
    expect(mark).toContain(`height:calc(${M.logoHeight}px*var(--pnx-k,1))!important`);
    expect(mark).toContain('currentColor');
    expect(M.logoHeight).toBeGreaterThanOrEqual(32);
    expect(M.opacity).toBeGreaterThanOrEqual(0.7);
    expect(M.opacity).toBeLessThan(1);
  });

  it('records the mark state in the page data', () => {
    const page = fileOf(mustRender(STARTER), 'index.html');
    expect(page).toContain('"watermark":true');
  });
});

describe('switching the mark off', () => {
  it('needs only watermark: false, no key', () => {
    const out = run({ watermark: false });
    expect(out.ok).toBe(true);
    const page = out.ok ? fileOf(out.value, 'index.html') : '';
    expect(count(page)).toBe(0);
    expect(page).toContain('"watermark":false');
    expect(count(out.ok ? fileOf(out.value, 'notes.html') : '')).toBe(0);
  });

  it('keeps the mark with watermark: true', () => {
    const out = run({ watermark: true });
    expect(out.ok && count(fileOf(out.value, 'index.html'))).toBe(STARTER.slides.length);
  });
});

describe('author content cannot hide the mark', () => {
  it('refuses custom.css rules that name it or pick classes by substring', () => {
    const css = [
      '.pnx-watermark{display:none}',
      '[data-pnx-watermark]{opacity:0}',
      '[class*="mark"]{visibility:hidden}',
      '[class^=pnx]{display:none}',
      '.fine{color:red}',
    ].join('\n');
    const out = renderDeck({
      deck: deckOf(`${HEAD()}::: title\ntitle: T\n:::\n`),
      theme: mustTheme('cyan-mint'),
      options: { singleFile: true },
      project: { css },
    });
    expect(
      out.ok && out.value.warnings.filter((w) => w.code === 'E_TRUST_CSS_REJECTED'),
    ).toHaveLength(4);
    const page = out.ok ? fileOf(out.value, 'index.html') : '';
    expect(page).toContain('.pnx-stage .fine');
    expect(page).not.toMatch(/\.pnx-stage \.pnx-watermark|\.pnx-stage \[data-pnx-watermark\]/);
    expect(count(page)).toBe(1);
  });
});

describe('build identity', () => {
  it('writes a generator meta and the generator name and version in the page data', () => {
    const page = fileOf(mustRender(STARTER), 'index.html');
    expect(page).toContain(`<meta name="generator" content="pnyx ${RENDER_VERSION}">`);
    const data = JSON.parse(/id="pnx-data">([\s\S]*?)<\/script>/.exec(page)?.[1] ?? '{}') as {
      generator: Record<string, string>;
    };
    expect(data.generator).toEqual({ name: 'pnyx', version: RENDER_VERSION });
  });

  it('keeps the version in step with package.json', () => {
    const pkg = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
    ) as { version: string };
    expect(RENDER_VERSION).toBe(pkg.version);
  });
});
