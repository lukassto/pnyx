import { describe, expect, it } from 'vitest';
import { contentBox, fitAspect, gridCells, rowCells } from '../../src/export/handout-geometry';
import { planHandout } from '../../src/export/handout-plan';
import type { DrawItem } from '../../src/export/handout-items';
import type { HandoutInput } from '../../src/ports';

const measure = (t: string, size: number): number => Array.from(t).length * size * 0.5;
const img = { bytes: new Uint8Array([1]), format: 'jpeg' as const };
const slides = (n: number, notes = 'Say hello and move on.'): HandoutInput['slides'] =>
  Array.from({ length: n }, (_, i) => ({
    number: i + 1,
    title: `Slide ${i + 1}`,
    notes,
    image: img,
  }));
const input = (over: Partial<HandoutInput> = {}): HandoutInput => ({
  title: 'Deck',
  lang: 'en',
  layout: 'slides-notes',
  perPage: 3,
  paper: 'a4',
  created: 0,
  aspect: 16 / 9,
  slides: slides(7),
  labels: { page: 'Page {n} of {total}', noNotes: 'No notes.', notes: 'Notes' },
  ...over,
});
const of = <K extends DrawItem['kind']>(items: DrawItem[], kind: K) =>
  items.filter((i): i is Extract<DrawItem, { kind: K }> => i.kind === kind);

describe('geometry', () => {
  it('splits the content box into rows and grid cells inside it', () => {
    const box = contentBox('a4');
    const rows = rowCells(box, 3);
    expect(rows).toHaveLength(3);
    expect(rows[2]!.y + rows[2]!.h).toBeCloseTo(box.y + box.h);
    const grid = gridCells(box, 6);
    expect(grid).toHaveLength(6);
    expect(grid[1]!.x).toBeGreaterThan(grid[0]!.x);
    expect(grid.every((c) => c.x + c.w <= box.x + box.w + 0.01)).toBe(true);
  });
  it('fits an aspect ratio into an area', () => {
    const r = fitAspect({ x: 0, y: 0, w: 100, h: 100 }, 2);
    expect(r).toMatchObject({ w: 100, h: 50 });
    expect(fitAspect({ x: 0, y: 0, w: 400, h: 50 }, 2)).toMatchObject({ w: 100, h: 50 });
  });
});

describe('planHandout', () => {
  it('puts the chosen number of slides on a page with numbers and a title', () => {
    const { pages } = planHandout(input(), measure);
    expect(pages).toHaveLength(3);
    expect(of(pages[0]!.items, 'image')).toHaveLength(3);
    expect(of(pages[2]!.items, 'image')).toHaveLength(1);
    const footers = pages.map(
      (p) => of(p.items, 'text').find((t) => t.text.startsWith('Page'))?.text,
    );
    expect(footers).toEqual(['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3']);
    expect(of(pages[0]!.items, 'text')[0]?.text).toBe('Deck');
  });
  it('prints the date right aligned when given', () => {
    const { pages } = planHandout(input({ date: '2026-12-02' }), measure);
    const date = of(pages[0]!.items, 'text').find((t) => t.text === '2026-12-02');
    expect(date?.align).toBe('right');
  });
  it('keeps every item inside the page', () => {
    for (const layout of ['slides-notes', 'grid', 'notes-only'] as const)
      for (const perPage of [2, 3, 4, 6]) {
        const { pages } = planHandout(input({ layout, perPage, paper: 'letter' }), measure);
        for (const item of pages.flatMap((p) => p.items)) {
          if (item.kind === 'image' || item.kind === 'frame') {
            expect(item.x).toBeGreaterThanOrEqual(0);
            expect(item.x + item.w).toBeLessThanOrEqual(612.01);
            expect(item.y + item.h).toBeLessThanOrEqual(792.01);
          }
        }
      }
  });
  it('draws lines for notes when a slide has none, in both note layouts', () => {
    const empty = planHandout(input({ slides: slides(1, ''), perPage: 2 }), measure);
    expect(of(empty.pages[0]!.items, 'rule').length).toBeGreaterThan(1);
    const grid = planHandout(input({ layout: 'grid', perPage: 4, slides: slides(2) }), measure);
    expect(of(grid.pages[0]!.items, 'rule').length).toBeGreaterThan(2);
  });
  it('shrinks long notes, then cuts them and counts the cut slides', () => {
    const long = 'word '.repeat(2000);
    const r = planHandout(input({ slides: slides(2, long), perPage: 6 }), measure);
    expect(r.truncated).toBe(2);
    const last = of(r.pages[0]!.items, 'text').filter((t) => t.text.endsWith('…'));
    expect(last.length).toBeGreaterThan(0);
    const fits = planHandout(input({ slides: slides(1, 'short note'), perPage: 2 }), measure);
    expect(fits.truncated).toBe(0);
  });
  it('flows the notes over pages in notes-only without images', () => {
    const r = planHandout(
      input({
        layout: 'notes-only',
        slides: slides(40, 'line one\nline two\nline three').map((s) => ({
          ...s,
          image: undefined,
        })),
      }),
      measure,
    );
    expect(r.pages.length).toBeGreaterThan(1);
    expect(r.pages.every((p) => of(p.items, 'image').length === 0)).toBe(true);
    const texts = r.pages.flatMap((p) => of(p.items, 'text')).map((t) => t.text);
    expect(texts).toContain('40. Slide 40');
    expect(texts.filter((t) => t === 'line two')).toHaveLength(40);
  });
  it('writes a placeholder for a slide without notes in notes-only', () => {
    const r = planHandout(input({ layout: 'notes-only', slides: slides(1, '') }), measure);
    expect(of(r.pages[0]!.items, 'text').some((t) => t.text === 'No notes.')).toBe(true);
  });
  it('still returns one page for a deck without slides', () => {
    expect(planHandout(input({ slides: [] }), measure).pages).toHaveLength(1);
  });
});
