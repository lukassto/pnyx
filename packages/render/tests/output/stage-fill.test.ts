import { describe, expect, it } from 'vitest';
import { RENDER_DEFAULTS } from '../../src/config/defaults';
import { fillCss, STAGE_UNITS_CSS } from '../../src/css/fill';
import { layoutStage, stageFor } from '../../src/output/stage';
import { STARTER, fileOf, mustRender } from '../fixtures/deck';

function dataOf(page: string): { aspect: { w: number; h: number; fill?: unknown } } {
  const match = /<script type="application\/json" id="pnx-data">([\s\S]*?)<\/script>/.exec(page);
  return JSON.parse(match?.[1] ?? 'null') as { aspect: { w: number; h: number } };
}

const FILL_RULE = 'data-aspect="fill"';

describe('stageFor', () => {
  it('keeps the fixed stages exactly as they are', () => {
    expect(stageFor('16:9')).toEqual({ w: 1920, h: 1080 });
    expect(stageFor('16:10')).toEqual({ w: 1920, h: 1200 });
    expect(stageFor('4:3', { w: 2560, h: 1080 })).toEqual({ w: 1920, h: 1440 });
  });

  it('gives a fill stage the export size, the base canvas and the range of the config', () => {
    const F = RENDER_DEFAULTS.stage.fill;
    const stage = stageFor('fill');
    expect(stage).toMatchObject({ w: F.export[0], h: F.export[1] });
    expect(stage.fill).toEqual({ w: 1920, h: 1080, min: 1.3333, max: 2.3333 });
    expect(layoutStage(stage)).toEqual({ w: 1920, h: 1080 });
  });

  it('exports a fill stage at the canvas of the asked window, clamped like the live stage', () => {
    expect(stageFor('fill', { w: 2200, h: 1100 })).toMatchObject({ w: 2160, h: 1080 });
    expect(stageFor('fill', { w: 1440, h: 900 })).toMatchObject({ w: 1920, h: 1200 });
    expect(stageFor('fill', { w: 3840, h: 1080 })).toMatchObject({ w: 2520, h: 1080 });
    expect(stageFor('fill', { w: 1280, h: 720 })).toMatchObject({ w: 1920, h: 1080 });
  });
});

describe('fill css', () => {
  it('only targets fill pages, keeps theme rules in charge and caps the content and the measure', () => {
    const css = fillCss();
    for (const rule of css.split('\n').filter((r) => !r.includes('.pnx-viewport')))
      expect(rule.startsWith(':where(html[data-aspect="fill"])')).toBe(true);
    expect(css).toContain(`${RENDER_DEFAULTS.stage.fill.content}px`);
    expect(css).toContain(`max-width:min(100%,${RENDER_DEFAULTS.stage.fill.measure}px)`);
    expect(css).toContain('container:pnx-slide/size');
    expect(css).toContain('.pnx-viewport{background:var(--pnx-bg)}');
    expect(STAGE_UNITS_CSS).toContain('--pnx-u:calc(var(--pnx-h,1080)*1px/100)');
  });
});

describe('render with a fill stage', () => {
  it('fills the browser by default', () => {
    const page = fileOf(mustRender(STARTER, 'cyan-mint'), 'index.html');
    expect(page).toContain('data-aspect="fill"');
    expect(dataOf(page).aspect).toMatchObject({ w: 1920, h: 1080 });
  });

  it('leaves a deck with a fixed shape untouched', () => {
    const out = mustRender(STARTER, 'cyan-mint', { aspect: '16:9' });
    expect(fileOf(out, 'assets/deck.css')).not.toContain(FILL_RULE);
    expect(dataOf(fileOf(out, 'index.html')).aspect).toEqual({ w: 1920, h: 1080 });
  });

  it('marks the page, carries the range in the data and prints at the export size', () => {
    const out = mustRender(STARTER, 'cyan-mint', { aspect: 'fill', size: { w: 2560, h: 1080 } });
    const page = fileOf(out, 'index.html');
    expect(page).toContain('data-aspect="fill"');
    const data = dataOf(page);
    expect(data.aspect).toMatchObject({ w: 2520, h: 1080 });
    expect(data.aspect.fill).toEqual({ w: 1920, h: 1080, min: 1.3333, max: 2.3333 });
    const css = fileOf(out, 'assets/deck.css');
    expect(css).toContain('@page{size:2520px 1080px;margin:0}');
    expect(css).toContain(FILL_RULE);
    expect(dataOf(fileOf(out, 'notes.html')).aspect.fill).toBeDefined();
  });

  it('reads the shape from the deck before the theme, and an option wins over both', () => {
    const deck = { ...STARTER, meta: { ...STARTER.meta, aspect: '4:3' as const } };
    expect(fileOf(mustRender(deck, 'cyan-mint'), 'index.html')).toContain('data-aspect="4:3"');
    expect(fileOf(mustRender(deck, 'cyan-mint', { aspect: '16:9' }), 'index.html')).toContain(
      'data-aspect="16:9"',
    );
  });
});
