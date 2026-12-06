import { uiMessages } from '../../src/messages';
import type { Env } from '../../src/dom/env';
import { fakeClock, FakeChannel, memoryStorage } from './fakes';

const SLIDES = ['One', 'Two', 'Three'];

function data(): string {
  return JSON.stringify({
    v: 1,
    deckId: 'testdeck',
    title: 'Test deck',
    lang: 'en',
    aspect: { w: 1920, h: 1080 },
    durationSec: 180,
    theme: { name: 't', scheme: 'dark' },
    slides: SLIDES.map((title, i) => ({
      id: `s${i}`,
      index: i,
      type: 'cards',
      title,
      timingSec: 60,
      notesHtml: `<p>Notes <em>${title}</em></p><img src=x onerror=alert(1)>`,
      notesText: title,
    })),
    ui: uiMessages('en'),
  });
}

const slideHtml = SLIDES.map(
  (t, i) =>
    `<section class="pnx-slide" id="s-s${i}"><h2>${t}</h2><p data-build="1">a</p><p data-build="2" data-anim="fade-up">b</p></section>`,
).join('');

export function deckMarkup(): string {
  return `<main class="pnx-viewport"><div class="pnx-stage">${slideHtml}</div></main><script type="application/json" id="pnx-data">${data()}</script>`;
}

export function notesMarkup(): string {
  return `<main id="pnx-notes-root"></main><template id="pnx-slides">${slideHtml}</template><script type="application/json" id="pnx-data">${data()}</script>`;
}

export function makeEnv(
  markup: string,
  opts: { hash?: string } = {},
): Env & { clock: ReturnType<typeof fakeClock>; storage: ReturnType<typeof memoryStorage> } {
  document.body.innerHTML = markup;
  window.location.hash = opts.hash ?? '';
  const clock = fakeClock();
  const storage = memoryStorage();
  let n = 0;
  const win = window;
  (win as unknown as { BroadcastChannel: unknown }).BroadcastChannel = FakeChannel;
  return { win, doc: document, clock, storage, randomId: () => `id${n++}` };
}

export const key = (k: string, init: KeyboardEventInit = {}): void => {
  window.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
};

/** A pointer event with the fields happy-dom lacks. */
export const ptr = (
  el: Element,
  type: string,
  x: number,
  y: number,
  extra: Record<string, unknown> = {},
): void => {
  const e = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    bubbles: true,
    cancelable: true,
    button: 0,
  });
  Object.assign(e, { pointerId: 1, pointerType: 'mouse', ...extra });
  el.dispatchEvent(e);
};

/** Give an element a fixed rectangle, since happy-dom does no layout. */
export function fixRect(
  el: Element,
  r: { left: number; top: number; width: number; height: number },
): void {
  el.getBoundingClientRect = () => ({
    ...r,
    right: r.left + r.width,
    bottom: r.top + r.height,
    x: r.left,
    y: r.top,
    toJSON: () => ({}),
  });
}
