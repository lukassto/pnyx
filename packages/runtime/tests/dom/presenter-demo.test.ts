// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, boot, en, useNotesPage } from '../helpers/presenter-page';
import { key, notesMarkup } from '../helpers/page';

useNotesPage();

/** The notes markup with slide 2 as an embedded demo and slide 3 as a demo in a window. */
function demoMarkup(): string {
  return notesMarkup().replace(
    /(<script type="application\/json" id="pnx-data">)([\s\S]*?)(<\/script>)/,
    (_m, a: string, json: string, c: string) => {
      const data = JSON.parse(json) as { slides: { demo?: string; demoUrl?: string }[] };
      data.slides[1]!.demo = 'embed';
      data.slides[2]!.demo = 'window';
      data.slides[2]!.demoUrl = 'https://example.org/app';
      return `${a}${JSON.stringify(data)}${c}`;
    },
  );
}

/** Every test slide has two build steps, so a slide takes three presses. */
const nextSlide = (): void => {
  for (let i = 0; i < 3; i++) key('PageDown');
};
const chip = (): HTMLElement => $('.pnx-demo-chip');

describe('the speaker page and a demo', () => {
  it('shows a chip while the demo is open, and U on the speaker page toggles the shared flag', () => {
    boot(demoMarkup());
    expect(chip().hidden).toBe(true);
    nextSlide();
    key('u');
    expect(chip().hidden).toBe(false);
    expect(chip().textContent).toBe(en['media.demoOpen']);
    key('u');
    expect(chip().hidden).toBe(true);
  });

  it('closes the demo with a click on the chip', () => {
    boot(demoMarkup());
    nextSlide();
    key('u');
    chip().click();
    expect(chip().hidden).toBe(true);
  });

  it('never opens a window or a frame itself', () => {
    boot(demoMarkup());
    nextSlide();
    key('u');
    expect(document.querySelector('iframe')).toBeNull();
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
  });

  it('opens a demo in a window from the speaker page, with the opener and referrer cut', () => {
    boot(demoMarkup());
    nextSlide();
    nextSlide();
    const seen: HTMLAnchorElement[] = [];
    document.addEventListener(
      'click',
      (e) => {
        const a = (e.target as HTMLElement).closest('a');
        if (a) {
          seen.push(a);
          e.preventDefault();
        }
      },
      { capture: true },
    );
    key('u');
    expect(seen).toHaveLength(1);
    expect(seen[0]?.getAttribute('href')).toBe('https://example.org/app');
    expect(seen[0]?.getAttribute('target')).toBe('_blank');
    expect(seen[0]?.getAttribute('rel')).toBe('noopener noreferrer');
    expect($('.pnx-toast').textContent).toBe(en['toast.demoWindow']);
  });

  it('says so on a slide without a demo and sends K to the deck page', () => {
    boot(demoMarkup());
    key('u');
    expect($('.pnx-toast').textContent).toBe(en['toast.demoNone']);
    key('k');
    expect($('.pnx-toast').textContent).toBe(en['toast.mediaDeckPage']);
  });
});
