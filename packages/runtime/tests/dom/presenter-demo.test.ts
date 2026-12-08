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
      const data = JSON.parse(json) as { slides: { demo?: string }[] };
      data.slides[1]!.demo = 'embed';
      data.slides[2]!.demo = 'window';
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

  it('points to the deck page for a demo in a window and says so when there is none', () => {
    boot(demoMarkup());
    key('u');
    expect($('.pnx-toast').textContent).toBe(en['toast.demoNone']);
    nextSlide();
    nextSlide();
    key('u');
    expect($('.pnx-toast').textContent).toBe(en['toast.demoDeckPage']);
    expect(chip().hidden).toBe(true);
  });
});
