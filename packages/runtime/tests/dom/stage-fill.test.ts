// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createPageOverlay } from '../../src/dom/ink';
import { mountStage } from '../../src/dom/stage';
import { initialState } from '../../src/logic/state';
import { makeEnv } from '../helpers/page';

const FILL = { w: 2560, h: 1440, min: 1.3333, max: 2.4 };

function parts(): { viewport: HTMLElement; stage: HTMLElement } {
  const viewport = document.querySelector<HTMLElement>('.pnx-viewport');
  const stage = document.querySelector<HTMLElement>('.pnx-stage');
  if (!viewport || !stage) throw new Error('fixture without stage');
  return { viewport, stage };
}

const sized = (w: number, h: number): void => {
  Object.assign(window, { innerWidth: w, innerHeight: h });
};

describe('mountStage', () => {
  it('keeps a fixed stage at its size and only scales it', () => {
    const env = makeEnv('<main class="pnx-viewport"><div class="pnx-stage"></div></main>');
    sized(2200, 1100);
    const { viewport, stage } = parts();
    const fit = mountStage(env, viewport, { w: 1920, h: 1080 }, { stage });
    expect(viewport.style.getPropertyValue('--pnx-w')).toBe('1920');
    expect(stage.style.getPropertyValue('--pnx-w')).toBe('');
    fit.stop();
  });

  it('gives a fill stage the canvas of the window and reports a new one on resize', () => {
    const env = makeEnv('<main class="pnx-viewport"><div class="pnx-stage"></div></main>');
    sized(2200, 1100);
    const { viewport, stage } = parts();
    const seen: string[] = [];
    const fit = mountStage(
      env,
      viewport,
      { w: 2560, h: 1440, fill: FILL },
      { stage, onCanvas: (w, h) => seen.push(`${w}x${h}`) },
    );
    expect(stage.style.getPropertyValue('--pnx-w')).toBe('2880');
    expect(stage.style.getPropertyValue('--pnx-h')).toBe('1440');
    expect(viewport.style.getPropertyValue('--pnx-w')).toBe('2880');
    sized(1440, 900);
    fit.refresh();
    expect(stage.style.getPropertyValue('--pnx-h')).toBe('1600');
    fit.refresh();
    expect(seen).toEqual(['2880x1440', '2560x1600']);
    fit.stop();
  });

  it('keeps the export size for a fill stage without a target, as the speaker preview does', () => {
    const env = makeEnv('<main class="pnx-viewport"><div class="pnx-stage"></div></main>');
    sized(2200, 1100);
    const { viewport } = parts();
    const fit = mountStage(env, viewport, { w: 2560, h: 1440, fill: FILL });
    expect(viewport.style.getPropertyValue('--pnx-w')).toBe('2560');
    fit.stop();
  });
});

describe('page overlay on a fill stage', () => {
  it('redraws the strokes in the new stage size, so a line keeps its place on the slide', () => {
    const env = makeEnv('<p></p>');
    const overlay = createPageOverlay(env, { w: 2560, h: 1440 });
    const stroke = { id: 'a', slide: 0, tool: 'pen' as const, color: 0, pts: [0, 0, 1, 1], l: 1 };
    overlay.render({ ...initialState(0), strokes: { a: stroke } }, 0);
    const board = overlay.el.querySelector('svg.pnx-ink');
    const before = overlay.el.querySelector('path')?.getAttribute('d') ?? '';
    overlay.resize(2880, 1440);
    expect(board?.getAttribute('viewBox')).toBe('0 0 2880 1440');
    const after = overlay.el.querySelector('path')?.getAttribute('d') ?? '';
    expect(after).not.toBe(before);
    expect(after).toContain('2880');
  });
});
