import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CHROME_CSS,
  DECK_RUNTIME_JS,
  NOTES_RUNTIME_JS,
  SPEAKER_CSS,
  uiMessages,
} from '../../packages/runtime/src/index';

/**
 * A minimal pair of pages that follows docs/reference/runtime-contract.md, used to test the
 * runtime without the render package. Neutral content written for this repository.
 */
export type Scheme = 'dark' | 'light';

const TOKENS: Record<Scheme, string> = {
  dark: '--pnx-bg:#06161b;--pnx-bg-alt:#0d2630;--pnx-surface:#0d2630;--pnx-ink:#e8f7f5;--pnx-muted:#8fb3b5;--pnx-dim:#5f8284;--pnx-accent:#2dd4bf;--pnx-accent-alt:#34d399;--pnx-good:#4ade80;--pnx-bad:#fb7185;--pnx-line:#1b3a45',
  light:
    '--pnx-bg:#ffffff;--pnx-bg-alt:#f4f6f8;--pnx-surface:#f4f6f8;--pnx-ink:#0f172a;--pnx-muted:#5b6676;--pnx-dim:#8793a3;--pnx-accent:#2563eb;--pnx-accent-alt:#7c3aed;--pnx-good:#16a34a;--pnx-bad:#dc2626;--pnx-line:#d9dee5',
};

const TITLES = ['Introduction to pnyx', 'Write a deck as data', 'Pick a theme', 'Build it', 'Present with notes', 'Draw while you talk', 'Questions'];

export interface FixtureOptions {
  readonly scheme?: Scheme;
  readonly aspect?: { w: number; h: number };
  readonly lang?: string;
  /** Number of slides; the seven base titles repeat with a number. Default: seven. */
  readonly count?: number;
  /** Notes HTML of a slide, in place of the two plain paragraphs. */
  readonly notesHtml?: (index: number, title: string) => string;
  /** Corner of the pnyx mark, as the renderer exposes it on the mark element. */
  readonly markCorner?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

function markHtml(corner: string): string {
  const [v, s] = corner.split('-');
  const css = `position:absolute!important;${v}:20px!important;${s}:96px!important;opacity:.6!important;visibility:visible!important;z-index:2147483647!important;pointer-events:none!important;font:700 20px/1 system-ui!important;color:#888`;
  return `<div class="pnx-watermark" data-pnx-watermark="mark" data-corner="${corner}" style="${css}">pnyx</div>`;
}

function slideHtml(i: number, title: string, corner: string): string {
  const body =
    i === 0
      ? `<h1 data-anim="fade-up">${title}</h1><p data-anim="fade-up" data-delay="120">Structured decks, rendered to one file.</p>`
      : `<h2 data-anim="fade-up">${title}</h2><ul><li data-build="1">Typed slides are the safe default</li><li data-build="2">Notes live with the slide</li><li data-build="3">The speaker page stays in sync</li></ul>`;
  return `<section class="pnx-slide" id="s-s${i}" data-index="${i}" data-type="${i === 0 ? 'title' : 'cards'}" data-transition="${i % 3 === 2 ? 'slide' : 'fade'}">${body}${markHtml(corner)}</section>`;
}

export function buildPages(opts: FixtureOptions = {}): { deck: string; notes: string } {
  const scheme = opts.scheme ?? 'dark';
  const aspect = opts.aspect ?? { w: 1920, h: 1080 };
  const lang = opts.lang ?? 'en';
  const titles = Array.from({ length: opts.count ?? TITLES.length }, (_, i) =>
    i < TITLES.length ? TITLES[i]! : `${TITLES[i % TITLES.length]} ${i + 1}`,
  );
  const slides = titles.map((title, i) => ({
    id: `s${i}`,
    index: i,
    type: i === 0 ? 'title' : 'cards',
    title,
    timingSec: i === 0 ? 30 : 60,
    steps: i === 0 ? 0 : 3,
    notesHtml:
      opts.notesHtml?.(i, title) ??
      `<p>Say a few words about <em>${title}</em>.</p><p>Keep it short. Then <code>move on</code>.</p>`,
    notesText: title,
  }));
  const data = JSON.stringify({
    v: 1,
    deckId: 'fixture1234',
    title: 'Introduction to pnyx',
    lang,
    aspect,
    durationSec: 360,
    theme: { name: 'fixture', scheme },
    slides,
    ui: uiMessages(lang),
  }).replace(/</g, '\\u003c');
  const css = `:root{${TOKENS[scheme]}}.pnx-slide{font-family:system-ui,sans-serif;color:var(--pnx-ink);background:var(--pnx-bg);padding:140px 160px;box-sizing:border-box}.pnx-slide h1{font-size:140px;margin:240px 0 24px}.pnx-slide h2{font-size:84px;margin:0 0 64px}.pnx-slide p,.pnx-slide li{font-size:44px;color:var(--pnx-muted)}.pnx-slide li{margin:0 0 28px}`;
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Introduction to pnyx</title><style>${css}</style><style>${CHROME_CSS}</style>`;
  const attrs = `lang="${lang}" data-theme="${scheme}" data-aspect="${aspect.w}:${aspect.h}"`;
  const slideMarkup = titles.map((title, i) => slideHtml(i, title, opts.markCorner ?? 'bottom-right')).join('');
  const dataEl = `<script type="application/json" id="pnx-data">${data}</script>`;
  return {
    deck: `<!doctype html><html ${attrs}><head>${head}</head><body><main class="pnx-viewport"><div class="pnx-stage" style="--pnx-w:${aspect.w};--pnx-h:${aspect.h}">${slideMarkup}</div></main>${dataEl}<script>${DECK_RUNTIME_JS}</script></body></html>`,
    notes: `<!doctype html><html ${attrs}><head>${head}<style>${SPEAKER_CSS}</style></head><body><main id="pnx-notes-root"></main><template id="pnx-slides">${slideMarkup}</template>${dataEl}<script>${NOTES_RUNTIME_JS}</script></body></html>`,
  };
}

/** Write index.html and notes.html into `dir`. Returns their file URLs. */
export function writeFixture(dir: string, opts: FixtureOptions = {}): { deck: string; notes: string } {
  mkdirSync(dir, { recursive: true });
  const pages = buildPages(opts);
  writeFileSync(join(dir, 'index.html'), pages.deck);
  writeFileSync(join(dir, 'notes.html'), pages.notes);
  return { deck: `file://${join(dir, 'index.html')}`, notes: `file://${join(dir, 'notes.html')}` };
}
