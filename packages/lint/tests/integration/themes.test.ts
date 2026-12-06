import { afterAll, describe, expect, it } from 'vitest';
import { parseDeck } from '@pnyx/core';
import { BUILTIN_THEMES, renderDeck, resolveTheme } from '@pnyx/render';
import type { BuiltinThemeName, RenderOutput } from '@pnyx/render';
import { createNodeFs, createPlaywrightPort } from '../../src/index';
import { STARTER_ASSETS, starterSource } from '../fixtures/render';

const browser = createPlaywrightPort({ env: process.env });
const fs = createNodeFs();
afterAll(() => browser.close());

const THEMES = Object.keys(BUILTIN_THEMES) as BuiltinThemeName[];
const ASPECTS = ['16:9', '16:10', '4:3'] as const;
type Aspect = (typeof ASPECTS)[number];
const HEIGHT: Record<Aspect, number> = { '16:9': 1080, '16:10': 1200, '4:3': 1440 };

function render(theme: BuiltinThemeName, aspect: Aspect): RenderOutput {
  const parsed = parseDeck(starterSource());
  const resolved = resolveTheme(theme);
  if (!parsed.ok || !resolved.ok) throw new Error('fixture');
  const out = renderDeck({
    deck: parsed.value.deck,
    theme: resolved.value,
    assets: STARTER_ASSETS,
    options: { aspect },
  });
  if (!out.ok) throw new Error(JSON.stringify(out.error));
  return out.value;
}

/** Opens the rendered starter deck, runs `source` in the page and removes the files again. */
async function inPage<T>(
  output: RenderOutput,
  source: string,
  options: { aspect: Aspect; query?: string; reducedMotion?: boolean; freeze?: boolean },
): Promise<T> {
  const dir = await fs.makeTempDir();
  try {
    for (const file of output.files) await fs.write(dir, file.path, file.content);
    for (const [path, bytes] of Object.entries(STARTER_ASSETS)) await fs.write(dir, path, bytes);
    const page = await browser.open(
      `${fs.url(dir, 'index.html')}${options.query ?? '?mode=print'}`,
      {
        viewport: { width: 1920, height: HEIGHT[options.aspect] },
        reducedMotion: options.reducedMotion ?? false,
        freeze: options.freeze ?? true,
      },
    );
    try {
      return await page.evaluate<T>(source);
    } finally {
      await page.close();
    }
  } finally {
    await fs.remove(dir);
  }
}

interface Probe {
  headings: { slide: string; px: number; wrap: string }[];
  bodies: { px: number; wrap: string }[];
  numerals: { text: string; h: number; px: number; left: number; titleLeft: number; w: number }[];
  watermarkHits: string[];
  marks: number;
  smallest: number;
}

/** Heading sizes, step numerals and every content box that touches the pnyx mark. */
const PROBE = `(() => {
  const num = (v) => parseFloat(v);
  const slides = [...document.querySelectorAll('section.pnx-slide')];
  const out = { headings: [], bodies: [], numerals: [], watermarkHits: [], marks: 0, smallest: 999 };
  for (const slide of slides) {
    const head = slide.querySelector('.pnx-head .pnx-heading');
    if (head) {
      const c = getComputedStyle(head);
      out.headings.push({ slide: slide.id, px: num(c.fontSize), wrap: c.textWrapStyle });
    }
    const body = slide.querySelector('.pnx-card-text, .pnx-lead');
    if (body) {
      const c = getComputedStyle(body);
      out.bodies.push({ px: num(c.fontSize), wrap: c.textWrapStyle });
    }
    for (const th of slide.querySelectorAll('th')) out.smallest = Math.min(out.smallest, num(getComputedStyle(th).fontSize));
    for (const n of slide.querySelectorAll('.pnx-step-num')) {
      const r = n.getBoundingClientRect();
      const title = n.parentElement.querySelector('.pnx-step-title').getBoundingClientRect();
      out.numerals.push({ text: n.textContent, h: r.height, w: r.width, px: num(getComputedStyle(n).fontSize), left: r.left, titleLeft: title.left });
    }
    const mark = slide.querySelector('[data-pnx-watermark]');
    if (!mark) continue;
    out.marks++;
    const m = mark.getBoundingClientRect();
    const boxes = slide.querySelectorAll('.pnx-frame *, .pnx-foot');
    for (const el of boxes) {
      if (el.closest('svg') && el.tagName !== 'svg') continue;
      const hasOwnText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() !== '');
      const visual = el.matches('img, svg:not(.pnx-ico), .pnx-card, .pnx-step, .pnx-event, .pnx-qr-card, .pnx-side, .pnx-link, pre, table');
      if (!hasOwnText && !visual) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top)
        out.watermarkHits.push(slide.id + ' ' + el.tagName.toLowerCase() + '.' + el.className);
    }
  }
  return out;
})()`;

describe('content slides in every theme and aspect', () => {
  for (const theme of THEMES) {
    for (const aspect of ASPECTS) {
      it(`${theme} at ${aspect}: confident titles, whole numerals, free corner`, async () => {
        const probe = await inPage<Probe>(render(theme, aspect), PROBE, { aspect });
        expect(probe.headings.length).toBeGreaterThanOrEqual(8);
        for (const h of probe.headings) {
          expect(h.px, `${h.slide} title size`).toBeGreaterThanOrEqual(56);
          expect(h.wrap, `${h.slide} title wrap`).toBe('balance');
        }
        for (const b of probe.bodies) expect(b.wrap).toBe('pretty');
        expect(probe.numerals.length).toBeGreaterThanOrEqual(3);
        for (const n of probe.numerals) {
          // The numeral must keep a box as tall as its glyphs, or a gradient text clip shows a strip.
          expect(n.h, `numeral ${n.text}`).toBeGreaterThanOrEqual(n.px * 0.8);
          expect(n.w, `numeral ${n.text} width`).toBeGreaterThanOrEqual(n.px);
          expect(Math.abs(n.left - n.titleLeft), `numeral ${n.text} axis`).toBeLessThanOrEqual(1);
        }
        // Table headers keep the lint minimum of 22 px, also in themes that scale body text down.
        expect(probe.smallest, 'table header size').toBeGreaterThanOrEqual(22);
        expect(probe.marks).toBeGreaterThanOrEqual(10);
        expect(probe.watermarkHits).toEqual([]);
      }, 60_000);
    }
  }
});

describe('moving signatures', () => {
  const NAME = `(() => { const s = document.querySelector('section.pnx-slide'); return getComputedStyle(s, '::before').animationName; })()`;

  it('bold-gradient turns its gradient in a normal run', async () => {
    const name = await inPage<string>(render('bold-gradient', '16:9'), NAME, {
      aspect: '16:9',
      query: '',
      freeze: false,
    });
    expect(name).toBe('pnx-spin');
  });

  it('bold-gradient rests with prefers-reduced-motion', async () => {
    const name = await inPage<string>(render('bold-gradient', '16:9'), NAME, {
      aspect: '16:9',
      query: '',
      reducedMotion: true,
      freeze: false,
    });
    expect(name).toBe('none');
  });

  it('bold-gradient rests with ?static', async () => {
    const name = await inPage<string>(render('bold-gradient', '16:9'), NAME, {
      aspect: '16:9',
      query: '?static',
      freeze: false,
    });
    expect(name).toBe('none');
  });
});

describe('mono-terminal scanlines', () => {
  it('leave the QR card on top and readable', async () => {
    const top = await inPage<string[]>(
      render('mono-terminal', '16:9'),
      `(() => [...document.querySelectorAll('.pnx-qr-card')].map((card) => {
        card.scrollIntoView();
        const r = card.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit && card.contains(hit) ? 'card' : (hit ? hit.tagName + '.' + hit.className : 'none');
      }))()`,
      { aspect: '16:9' },
    );
    expect(top.length).toBeGreaterThanOrEqual(2);
    expect(top.every((hit) => hit === 'card')).toBe(true);
  }, 60_000);
});
