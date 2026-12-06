import { afterEach, beforeEach } from 'vitest';
import { bootNotes } from '../../src/notes/main';
import { FakeChannel } from './fakes';
import { makeEnv, notesMarkup } from './page';

// The type parameter only picks the element type the test expects.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
export const $ = <T extends Element = HTMLElement>(sel: string): T =>
  document.querySelector<T>(sel)!;
const $$ = (sel: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(sel));

/** Registers the page set-up and tear-down of a settings test file and returns the booter. */
export function settingsPage(): { boot(): ReturnType<typeof makeEnv> } {
  let stop: (() => void) | null = null;
  const url = (u: string): void => window.history.replaceState(null, '', u);
  beforeEach(() => {
    FakeChannel.hubs.clear();
    url('/notes.html');
  });
  afterEach(() => {
    stop?.();
    stop = null;
    url('/');
  });
  return {
    boot() {
      const env = makeEnv(notesMarkup());
      stop = bootNotes(env)!;
      $('button[aria-label="Settings"]').click();
      return env;
    },
  };
}

export const button = (label: string): HTMLElement =>
  $$('.pnx-settings button').find((b) => b.textContent === label)!;
export const paste = (): HTMLTextAreaElement => $<HTMLTextAreaElement>('.pnx-paste');
export const toast = (): string => $('.pnx-toast').textContent;
export const settingsText = (look: Record<string, string>): string =>
  JSON.stringify({ pnyx: 'settings', v: 1, profile: 'custom', values: look });
export const flush = (): Promise<unknown> => new Promise((r) => setTimeout(r, 0));
export const fileOf = (text: string): { text(): Promise<string> } => ({
  text: () => Promise.resolve(text),
});
