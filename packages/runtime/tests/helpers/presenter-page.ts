import { afterEach, beforeEach } from 'vitest';
import { bootSpeaker as bootNotes } from '../../src/speaker/boot';
import { uiMessages } from '../../src/messages';
import { FakeChannel } from './fakes';
import { fixRect, makeEnv, notesMarkup, ptr } from './page';

// The type parameter only picks the element type the test expects.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
export const $ = <T extends Element = HTMLElement>(sel: string): T =>
  document.querySelector<T>(sel)!;
export const $$ = (sel: string): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>(sel));
export const en = uiMessages('en');
export const url = (u: string): void => window.history.replaceState(null, '', u);

let stop: (() => void) | null = null;

/** Remembers the stop function of a booted page, so the test cleanup ends it. */
export function track(stopPage: () => void): void {
  stop = stopPage;
}

/** Ends the booted page now, for tests that boot a second one. */
export function stopNow(): void {
  stop?.();
  stop = null;
}

/** Starts each test on a clean notes address and stops the booted page afterwards. */
export function useNotesPage(): void {
  beforeEach(() => {
    FakeChannel.hubs.clear();
    url('/notes.html');
  });
  afterEach(() => {
    stop?.();
    stop = null;
    url('/');
  });
}

/** Boots the speaker page on `markup` with a stage of known size. */
export function boot(markup = notesMarkup()) {
  const env = makeEnv(markup);
  stop = bootNotes(env)!;
  fixRect($('.pnx-preview-current .pnx-stage'), { left: 0, top: 0, width: 1000, height: 562 });
  return env;
}

/** Clicks the preview at a point: move, press, release. */
export const drop = (x: number, y: number): void => {
  const vp = $('.pnx-preview-current .pnx-viewport');
  ptr(vp, 'pointermove', x, y);
  ptr(vp, 'pointerdown', x, y);
  ptr(vp, 'pointerup', x, y);
};
