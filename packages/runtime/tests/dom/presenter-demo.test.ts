// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { boot, useNotesPage } from '../helpers/presenter-page';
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

describe('the speaker page and a demo', () => {
  it('never opens a window or a frame itself', () => {
    boot(demoMarkup());
    nextSlide();
    key('u');
    expect(document.querySelector('iframe')).toBeNull();
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
  });
});
