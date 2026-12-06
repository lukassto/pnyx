import type { RawText } from '../../src/collect/raw';
import type { ImageBlock, Measurements, Part, SlideMeasure, TextBlock } from '../../src/types';

export const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });

/** A text block with sensible defaults: 38 px body text on a dark background. */
export function text(over: Partial<TextBlock> = {}): TextBlock {
  return {
    sel: '#s-a p',
    role: 'body',
    box: box(96, 300, 800, 50),
    fontSize: 38,
    weight: 400,
    family: 'Inter, sans-serif',
    colors: ['rgba(232, 247, 245, 1)'],
    opacity: 1,
    bg: 'rgba(6, 22, 27, 1)',
    lines: 1,
    lastLineWords: 5,
    words: 5,
    text: 'five words in one line',
    align: 'left',
    cyrillic: false,
    glyphsOk: true,
    emoji: 0,
    code: false,
    decor: false,
    area: 20_000,
    ...over,
  };
}

export const image = (over: Partial<ImageBlock> = {}): ImageBlock => ({
  sel: '#s-a img',
  src: 'images/a.png',
  natW: 1920,
  natH: 1080,
  w: 960,
  h: 540,
  box: box(96, 200, 960, 540),
  complete: true,
  fit: 'cover',
  ...over,
});

export const part = (sel: string, b = box(96, 300, 400, 300)): Part => ({ sel, box: b });

export function slide(over: Partial<SlideMeasure> = {}): SlideMeasure {
  const id = over.id ?? 'a';
  return {
    id,
    index: 0,
    type: 'cards',
    width: 1920,
    height: 1080,
    scrollWidth: 1920,
    scrollHeight: 1080,
    texts: [text({ sel: `#s-${id} p` })],
    images: [],
    cards: [],
    columns: [],
    visuals: 1,
    presenter: [],
    custom: [],
    notesWords: 20,
    timingSec: 60,
    ...over,
  };
}

/** Slides with consecutive indexes. */
export function deck(
  slides: readonly Partial<SlideMeasure>[],
  over: Partial<Measurements> = {},
): Measurements {
  return {
    stage: { w: 1920, h: 1080 },
    slides: slides.map((s, i) => slide({ id: `s${i + 1}`, index: i, ...s })),
    tokens: ['rgba(232, 247, 245, 1)', 'rgba(6, 22, 27, 1)'],
    motion: { running: 0, selectors: [] },
    failed: [],
    files: [],
    options: { trust: 'strict' },
    ...over,
  };
}

/** What the browser returns for a text block: the derived fields are replaced by word boxes. */
export function rawText(block: TextBlock, wordBoxes: RawText['wordBoxes']): RawText {
  const derived = new Set(['box', 'lines', 'lastLineWords', 'words', 'area', 'samples']);
  const kept = Object.entries(block).filter(([key]) => !derived.has(key));
  return { ...(Object.fromEntries(kept) as Omit<RawText, 'wordBoxes'>), wordBoxes };
}
