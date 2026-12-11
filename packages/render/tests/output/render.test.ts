import { describe, expect, it } from 'vitest';
import { SLIDE_TYPES } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../../src/config/defaults';
import { cspHash } from '../../src/csp/sha256';
import { renderDeck } from '../../src/output/render';
import {
  CHROME_CSS,
  DECK_RUNTIME_JS,
  NOTES_RUNTIME_JS,
  uiMessages,
} from '../../src/runtime/bridge';
import { BUILTIN_THEMES } from '../../src/theme/builtin/index';
import type { BuiltinThemeName } from '../../src/theme/builtin/index';
import {
  STARTER,
  STARTER_ASSETS,
  deckWith,
  fileOf,
  mustRender,
  mustTheme,
  png,
  slideOf,
} from '../fixtures/deck';

const themes = Object.keys(BUILTIN_THEMES) as BuiltinThemeName[];

function dataOf(page: string): Record<string, unknown> {
  const match = /<script type="application\/json" id="pnx-data">([\s\S]*?)<\/script>/.exec(page);
  return JSON.parse(match?.[1] ?? 'null') as Record<string, unknown>;
}

const csp = (page: string): string =>
  (/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(page)?.[1] ?? '').replaceAll(
    '&#39;',
    "'",
  );

describe('brand head', () => {
  const head = (page: string): string => page.slice(0, page.indexOf('</head>'));

  it('puts a self-contained favicon and the theme colour on both pages', () => {
    const out = mustRender(STARTER, 'cyan-mint');
    for (const name of ['index.html', 'notes.html']) {
      const h = head(fileOf(out, name));
      expect(h).toContain('<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg ');
      expect(h).toMatch(/<meta name="theme-color" content="#[0-9A-Fa-f]{6}">/);
      expect(h).not.toMatch(/rel="(manifest|apple-touch-icon)"/);
    }
  });

  it('keeps the page title and the CSP as they were', () => {
    const page = fileOf(mustRender(STARTER, 'cyan-mint'), 'index.html');
    expect(head(page)).toContain('<title>Introduction to pnyx</title>');
    expect(csp(page)).toContain('img-src data:');
    expect(csp(page)).toContain("connect-src 'none'");
  });

  it('takes the colours of the theme and of the scheme the page opens in', () => {
    const theme = mustTheme('cyan-mint');
    const primary = fileOf(mustRender(STARTER, 'cyan-mint'), 'index.html');
    expect(head(primary)).toContain(`content="${theme.theme.colors.bg}"`);
    const alt = fileOf(mustRender(STARTER, 'cyan-mint', { scheme: 'alt' }), 'index.html');
    const wanted = theme.theme.colorsAlt?.bg ?? theme.theme.colors.bg;
    expect(head(alt)).toContain(`content="${wanted}"`);
  });

  it('adds only a few hundred bytes to the head', () => {
    const page = fileOf(mustRender(STARTER, 'cyan-mint'), 'index.html');
    const line = /<link rel="icon"[^\n]*\n<meta name="theme-color"[^\n]*\n/.exec(page)?.[0] ?? '';
    expect(line.length).toBeGreaterThan(200);
    expect(line.length).toBeLessThan(700);
  });
});

describe('files', () => {
  it('writes the pages, the assets and only the fonts the theme uses', () => {
    const out = mustRender(STARTER, 'clean-light');
    expect(out.files.map((f) => f.path).sort()).toEqual([
      'assets/deck.css',
      'assets/deck.js',
      'assets/inter.woff2',
      'assets/jetbrainsmono.woff2',
      'assets/notes.js',
      'index.html',
      'notes.html',
    ]);
    expect(out.entry).toBe('index.html');
    const font = out.files.find((f) => f.path === 'assets/inter.woff2');
    expect(font?.content).toBeInstanceOf(Uint8Array);
    expect(font?.contentType).toBe('font/woff2');
    expect(out.files.find((f) => f.path === 'assets/deck.css')?.contentType).toContain('text/css');
  });

  it('writes two files in single-file mode with everything inlined', () => {
    const out = mustRender(STARTER, 'cyan-mint', { singleFile: true });
    expect(out.files.map((f) => f.path)).toEqual(['index.html', 'notes.html']);
    const page = fileOf(out, 'index.html');
    expect(page).toContain('<style>');
    expect(page).toContain('data:font/woff2;base64,');
    expect(page).toContain('data:image/png;base64,');
    // The favicon is a link too, but it carries its picture as a data URI and loads nothing.
    expect(page).not.toMatch(/<link(?! rel="icon" type="image\/svg\+xml" href="data:)/);
    expect(page).not.toContain(' src="assets/');
  });

  it('is deterministic: the same input twice gives identical bytes', () => {
    for (const options of [{}, { singleFile: true }]) {
      const a = mustRender(STARTER, 'warm-editorial', options);
      const b = mustRender(STARTER, 'warm-editorial', options);
      expect(a.files.length).toBe(b.files.length);
      a.files.forEach((file, index) => {
        expect(file.path).toBe(b.files[index]?.path);
        expect(Buffer.from(typeof file.content === 'string' ? file.content : file.content)).toEqual(
          Buffer.from(
            typeof (b.files[index]?.content ?? '') === 'string'
              ? (b.files[index]?.content as string)
              : (b.files[index]?.content as Uint8Array),
          ),
        );
      });
    }
  });
});

describe('content security policy', () => {
  it('lists the hash of every inline script and nothing else in single-file mode', () => {
    const out = mustRender(STARTER, 'cyan-mint', { singleFile: true });
    for (const [name, code] of [
      ['index.html', DECK_RUNTIME_JS],
      ['notes.html', NOTES_RUNTIME_JS],
    ] as const) {
      const page = fileOf(out, name);
      const inline = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? '');
      expect(inline).toHaveLength(1);
      expect(csp(page)).toContain(`script-src ${cspHash(inline[0] ?? '')}`);
      expect(inline[0]?.replace(/<\\\//g, '</')).toBe(code);
      expect(csp(page)).not.toContain("'self'");
    }
  });

  it('allows only files next to the page in multi-file mode', () => {
    const page = fileOf(mustRender(STARTER), 'index.html');
    expect(csp(page)).toContain("script-src 'self'");
    expect(page).toContain('<script src="assets/deck.js"></script>');
    expect(csp(page)).toContain("default-src 'none'");
  });

  it('opens connect-src only for live reload', () => {
    expect(
      csp(fileOf(mustRender(STARTER, 'cyan-mint', { liveReload: true }), 'index.html')),
    ).toContain("connect-src 'self'");
    expect(csp(fileOf(mustRender(STARTER), 'index.html'))).toContain("connect-src 'none'");
  });
});

describe('no network', () => {
  it.each(themes)('single-file output of %s has no external URL and no fetch', (theme) => {
    const relative: Deck = {
      meta: STARTER.meta,
      slides: STARTER.slides.map((slide) =>
        slide.type === 'links'
          ? { ...slide, links: slide.links.map((l) => ({ ...l, url: 'docs/page.md' })) }
          : slide.type === 'qr' || slide.type === 'closing' || slide.type === 'demo'
            ? { ...slide, url: 'docs/page.md' }
            : slide,
      ),
    };
    const out = mustRender(relative, theme, { singleFile: true });
    for (const name of ['index.html', 'notes.html']) {
      const page = fileOf(out, name).replaceAll('http://www.w3.org/2000/svg', '');
      expect(page.match(/https?:\/\/[^\s"'`)<>]+/g) ?? []).toEqual([]);
      expect(page).not.toMatch(/\bfetch\(|XMLHttpRequest|importScripts|\beval\(/);
      expect(page).not.toMatch(/@import|<link[^>]+href="http/);
    }
  });
});

describe('pnx-data', () => {
  const out = mustRender(STARTER, 'cyan-mint');
  const data = dataOf(fileOf(out, 'index.html')) as {
    v: number;
    deckId: string;
    title: string;
    lang: string;
    aspect: { w: number; h: number };
    durationSec: number;
    theme: { name: string; scheme: string };
    slides: {
      id: string;
      index: number;
      type: string;
      title: string;
      timingSec: number;
      notesHtml: string;
      notesText: string;
      spokenWords: number;
    }[];
    ui: Record<string, string>;
  };

  it('follows the contract', () => {
    expect(data.v).toBe(1);
    expect(data.deckId).toMatch(/^[0-9a-f]{12}$/);
    expect(data).toMatchObject({
      title: 'Introduction to pnyx',
      lang: 'en',
      aspect: { w: 1920, h: 1080 },
      durationSec: 600,
      theme: { name: 'cyan-mint', scheme: 'dark' },
    });
    expect(data.slides).toHaveLength(STARTER.slides.length);
    expect(data.slides[0]).toMatchObject({
      id: 'introduction-to-pnyx',
      index: 0,
      type: 'title',
      title: 'Introduction to pnyx',
    });
    expect(data.slides[0]?.notesHtml).toBe(`<p>${STARTER.slides[0]?.notes ?? ''}</p>`);
    expect(data.slides[0]?.notesText).toContain('Welcome everyone');
    expect(data.slides[0]?.spokenWords).toBeGreaterThan(0);
    expect(data.ui).toEqual(uiMessages('en'));
  });

  it('shares the same data between both pages and the timings add up to the plan', () => {
    expect(dataOf(fileOf(out, 'notes.html'))).toEqual(dataOf(fileOf(out, 'index.html')));
    const total = data.slides.reduce((sum, slide) => sum + slide.timingSec, 0);
    expect(Math.abs(total - data.durationSec)).toBeLessThan(data.slides.length);
  });

  it('carries the presenter block of the deck, and nothing when the deck has none', () => {
    expect(data).not.toHaveProperty('presenter');
    const page = fileOf(
      mustRender(deckWith([slideOf('title')], { presenter: { layout: 'notes', notesSize: 2 } })),
      'notes.html',
    );
    expect(dataOf(page).presenter).toEqual({ layout: 'notes', notesSize: 2 });
  });

  it('picks the ui catalog by language and falls back to English', () => {
    const de = dataOf(
      fileOf(mustRender(deckWith([slideOf('title')], { lang: 'de' })), 'index.html'),
    ) as { ui: Record<string, string> };
    expect(de.ui).toEqual(uiMessages('de'));
    const xx = dataOf(
      fileOf(mustRender(deckWith([slideOf('title')], { lang: 'xx' })), 'index.html'),
    ) as { ui: Record<string, string> };
    expect(xx.ui).toEqual(uiMessages('en'));
  });

  it('uses the slide timing, then the default, then the shared rest', () => {
    const slides = [{ ...slideOf('title'), timing: 100 }, slideOf('section'), slideOf('statement')];
    const d = dataOf(fileOf(mustRender(deckWith(slides, { duration: 5 })), 'index.html')) as {
      slides: { timingSec: number }[];
    };
    expect(d.slides.map((s) => s.timingSec)).toEqual([100, 100, 100]);
    const e = dataOf(
      fileOf(
        mustRender(deckWith(slides, { duration: 5, timing: { defaultSeconds: 30 } })),
        'index.html',
      ),
    ) as { slides: { timingSec: number }[] };
    expect(e.slides.map((s) => s.timingSec)).toEqual([100, 30, 30]);
  });
});

describe('page structure', () => {
  const deck = fileOf(mustRender(STARTER), 'index.html');
  const notes = fileOf(mustRender(STARTER), 'notes.html');

  it('has the markup the runtime looks for', () => {
    expect(deck).toContain(
      '<html lang="en" data-theme="cyan-mint" data-aspect="16:9" data-scheme="primary">',
    );
    expect(deck).toContain(
      '<main class="pnx-viewport"><div class="pnx-stage" style="--pnx-w:1920;--pnx-h:1080">',
    );
    expect(deck.match(/<section class="pnx-slide /g)).toHaveLength(STARTER.slides.length);
    expect(deck).toMatch(
      /<section class="pnx-slide pnx-title" id="s-introduction-to-pnyx" data-index="0" data-type="title"/,
    );
    expect(notes).toContain('<template id="pnx-slides">');
    expect(notes).toContain('<main id="pnx-notes-root"></main>');
    expect(notes).toContain('<script src="assets/notes.js"></script>');
  });

  it('keeps ids inside the reserved scheme', () => {
    for (const page of [deck, notes]) {
      const ids = [
        ...page
          .replace(/<script type="application\/json"[\s\S]*?<\/script>/, '')
          .matchAll(/\sid="([^"]*)"/g),
      ].map((m) => m[1] ?? '');
      for (const id of ids)
        expect(id.startsWith('s-') || RENDER_DEFAULTS.reservedIds.includes(id as never), id).toBe(
          true,
        );
    }
  });

  it('supports the other aspect ratios, the print mode and the alternate scheme', () => {
    const wide = fileOf(mustRender(STARTER, 'clean-light', { aspect: '16:10' }), 'index.html');
    expect(wide).toContain('data-aspect="16:10"');
    expect(wide).toContain('--pnx-h:1200');
    expect(fileOf(mustRender(STARTER, 'clean-light', { aspect: '4:3' }), 'index.html')).toContain(
      '--pnx-h:1440',
    );
    const print = fileOf(mustRender(STARTER, 'cyan-mint', { print: true }), 'index.html');
    expect(print).toContain('class="pnx-print pnx-static"');
    const alt = dataOf(
      fileOf(mustRender(STARTER, 'clean-light', { scheme: 'alt' }), 'index.html'),
    ) as { theme: { scheme: string } };
    expect(alt.theme.scheme).toBe('dark');
  });

  it('writes the css with page size, print colours, reduced motion and the theme signature', () => {
    const css = fileOf(mustRender(STARTER, 'cyan-mint'), 'assets/deck.css');
    expect(css).toContain('@page{size:1920px 1080px;margin:0}');
    expect(css).toContain('print-color-adjust:exact');
    expect(css).toContain('@keyframes pnx-glow');
    expect(css).toContain(CHROME_CSS.slice(0, 60));
    expect(
      fileOf(mustRender(STARTER, 'clean-light', { aspect: '4:3' }), 'assets/deck.css'),
    ).toContain('size:1920px 1440px');
    expect(css).toContain('--pnx-transition-duration');
  });

  it('honours the asset base', () => {
    const page = fileOf(mustRender(STARTER, 'cyan-mint', { assetBase: 'static/' }), 'index.html');
    expect(page).toContain('href="static/deck.css"');
    expect(page).toContain('src="static/deck.js"');
  });
});

describe('issues', () => {
  it('fails for a missing or invalid image and warns for unused files and small images', () => {
    const missing = renderDeck({ deck: STARTER, theme: mustTheme('cyan-mint'), assets: {} });
    expect(!missing.ok && missing.error[0]?.code).toBe('E_RENDER_IMAGE_MISSING');
    const bad = renderDeck({
      deck: STARTER,
      theme: mustTheme('cyan-mint'),
      assets: { 'images/overview.png': new Uint8Array([1, 2, 3]) },
    });
    expect(!bad.ok && bad.error[0]?.code).toBe('E_RENDER_IMAGE_INVALID');
    const warned = renderDeck({
      deck: STARTER,
      theme: mustTheme('cyan-mint'),
      assets: { ...STARTER_ASSETS, 'extra.png': png() },
    });
    expect(warned.ok && warned.value.warnings.map((w) => w.code)).toEqual([
      'E_RENDER_IMAGE_UNUSED',
    ]);
    const small = renderDeck({
      deck: STARTER,
      theme: mustTheme('cyan-mint'),
      assets: { ...STARTER_ASSETS, 'images/overview.png': png(800, 450) },
    });
    expect(small.ok && small.value.warnings.map((w) => w.code)).toEqual(['E_RENDER_IMAGE_SMALL']);
  });

  it('warns once per font role when Cyrillic text meets a font without Cyrillic', () => {
    const deck = deckWith([{ ...slideOf('statement'), text: 'Привет мир' } as never]);
    const out = mustRender(deck, 'bold-gradient', {}, {});
    const codes = out.warnings.map((w) => `${w.code} ${w.path}`);
    expect(codes).toEqual([
      'E_RENDER_CYRILLIC_FONT theme.fonts.body',
      'E_RENDER_CYRILLIC_FONT theme.fonts.heading',
    ]);
    expect(mustRender(deck, 'cyan-mint', {}, {}).warnings).toEqual([]);
    expect(mustRender(deckWith([slideOf('statement')]), 'bold-gradient', {}, {}).warnings).toEqual(
      [],
    );
    expect(out.files.some((f) => f.path === 'assets/manrope.woff2')).toBe(true);
  });

  it('warns for a QR address that is too long and still renders the slide', () => {
    const slide = { ...slideOf('qr'), url: `https://example.org/${'a'.repeat(280)}` } as never;
    const out = mustRender(deckWith([slide]), 'cyan-mint', {}, {});
    expect(out.warnings.map((w) => w.code)).toContain('E_RENDER_QR_TOO_LONG');
    expect(fileOf(out, 'index.html')).not.toContain('pnx-qr-card');
  });

  it('refuses a slide type without a layout', () => {
    const result = renderDeck({
      deck: deckWith([{ ...slideOf('title'), type: 'mystery' } as never]),
      theme: mustTheme('cyan-mint'),
    });
    expect(!result.ok && result.error[0]?.code).toBe('E_SCHEMA_UNKNOWN_SLIDE_TYPE');
  });
});

describe('size report', () => {
  it('stays inside the budget for every theme and prints the table', () => {
    const rows = themes.map((theme) => {
      const out = mustRender(STARTER, theme, { singleFile: true });
      const bytes = fileOf(out, 'index.html').length;
      const multi = mustRender(STARTER, theme);
      const fonts = multi.files
        .filter((f) => f.path.endsWith('.woff2'))
        .reduce((s, f) => s + f.content.length, 0);
      const css = fileOf(multi, 'assets/deck.css').length;
      return {
        theme,
        singleKB: Math.round(bytes / 1024),
        fontsKB: Math.round(fonts / 1024),
        cssKB: Math.round(css / 1024),
      };
    });
    console.table(rows);
    for (const row of rows) {
      expect(row.singleKB).toBeLessThan(490);
      expect(row.fontsKB).toBeLessThan(160);
      expect(row.cssKB).toBeLessThan(150);
    }
  });

  it('covers every slide type in the starter deck', () => {
    // The diagram type needs a browser at build time, so the starter has none.
    expect(new Set(STARTER.slides.map((s) => s.type)).size).toBe(SLIDE_TYPES.length - 1);
  });
});
