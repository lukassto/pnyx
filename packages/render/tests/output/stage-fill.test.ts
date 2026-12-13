import { describe, expect, it } from 'vitest';
import { RENDER_DEFAULTS } from '../../src/config/defaults';
import { fillCss, STAGE_UNITS_CSS } from '../../src/css/fill';
import { canvasOf, layoutStage, stageFor } from '../../src/output/stage';
import { STARTER, fileOf, mustRender } from '../fixtures/deck';

function dataOf(page: string): { aspect: { w: number; h: number; fill?: unknown } } {
  const match = /<script type="application\/json" id="pnx-data">([\s\S]*?)<\/script>/.exec(page);
  return JSON.parse(match?.[1] ?? 'null') as { aspect: { w: number; h: number } };
}

const FILL_RULE = 'data-aspect="fill"';
const RANGE = { min: 1.3333, max: 2.4 };

describe('stageFor', () => {
  it('keeps the fixed frames exactly as they are', () => {
    expect(stageFor('16:9')).toEqual({ w: 1920, h: 1080 });
    expect(stageFor('16:10')).toEqual({ w: 1920, h: 1200 });
    expect(stageFor('4:3', { size: { w: 3440, h: 1440 }, typeScale: 1.3 })).toEqual({
      w: 1920,
      h: 1440,
    });
  });

  it('gives a fill stage the export window, the canvas of the config and the range', () => {
    const F = RENDER_DEFAULTS.stage.fill;
    const stage = stageFor('fill');
    expect(stage).toMatchObject({ w: F.export[0], h: F.export[1], side: 0.018 });
    expect(stage.fill).toEqual({ w: 2560, h: 1440, ...RANGE });
    expect(layoutStage(stage)).toEqual({ w: 2560, h: 1440 });
    expect(canvasOf(stage)).toEqual({ w: 2560, h: 1440 });
  });

  it('makes text larger with a higher typeScale by making the canvas smaller', () => {
    expect(stageFor('fill', { typeScale: 1.25 }).fill).toMatchObject({ w: 2048, h: 1152 });
    expect(stageFor('fill', { density: 'roomy' })).toMatchObject({
      side: 0.05,
      fill: { w: 2048, h: 1152 },
    });
    expect(stageFor('fill', { density: 'roomy', typeScale: 1 }).fill).toMatchObject({ w: 2560 });
    // Out-of-range values are held at the bounds of the format.
    expect(stageFor('fill', { typeScale: 9 }).fill?.h).toBe(1080);
    expect(stageFor('fill', { typeScale: 0.1 }).fill?.h).toBe(1920);
  });

  it('prints a fill stage at the canvas of the asked window', () => {
    expect(canvasOf(stageFor('fill', { size: { w: 3440, h: 1440 } }))).toEqual({
      w: 3440,
      h: 1440,
    });
    expect(canvasOf(stageFor('fill', { size: { w: 3840, h: 1440 } }))).toEqual({
      w: 3456,
      h: 1440,
    });
    expect(canvasOf(stageFor('fill', { size: { w: 1440, h: 900 } }))).toEqual({ w: 2560, h: 1600 });
  });
});

describe('fill css', () => {
  it('only targets fill pages, keeps theme rules in charge and has no fixed canvas', () => {
    const css = fillCss();
    for (const rule of css.split('\n').filter((r) => r.startsWith(':')))
      expect(rule.startsWith(':where(html[data-aspect="fill"]')).toBe(true);
    expect(css).toContain('--pnx-pad:var(--pnx-side)');
    expect(css).toContain('--pnx-side-share:0.018');
    expect(css).toContain('[data-stage-density="roomy"]) .pnx-slide{--pnx-side-share:0.05}');
    expect(css).toContain(`max-width:min(100%,${RENDER_DEFAULTS.stage.fill.measure}em)`);
    expect(css).not.toMatch(/pnx-card-text|pnx-step-text/);
    expect(css).toContain('container:pnx-slide/size');
    expect(css).toContain('.pnx-viewport{background:var(--pnx-edge,var(--pnx-bg))}');
    // Glyphs grow with the canvas width between 1 and a ceiling, and stay 1 without the variable.
    expect(css).toMatch(/--pnx-k:clamp\(1,calc\(var\(--pnx-w\)\/2560\*4\/3\),1\.8\)/);
    expect(`${css}${STAGE_UNITS_CSS}`).not.toMatch(/1080|1920/);
    expect(STAGE_UNITS_CSS).toContain('--pnx-u:calc(var(--pnx-h)*1px/100)');
  });
});

describe('render with a fill stage', () => {
  it('fills the browser by default', () => {
    const page = fileOf(mustRender(STARTER, 'cyan-mint'), 'index.html');
    expect(page).toContain('data-aspect="fill"');
    expect(page).not.toContain('data-stage-density');
    expect(dataOf(page).aspect).toMatchObject({ w: 2560, h: 1440 });
  });

  it('leaves a deck with a fixed frame untouched', () => {
    const out = mustRender(STARTER, 'cyan-mint', { aspect: '16:9' });
    expect(fileOf(out, 'assets/deck.css')).not.toContain(FILL_RULE);
    expect(dataOf(fileOf(out, 'index.html')).aspect).toEqual({ w: 1920, h: 1080 });
  });

  it('marks the page, carries the range in the data and prints at the export canvas', () => {
    const out = mustRender(STARTER, 'cyan-mint', { aspect: 'fill', size: { w: 3440, h: 1440 } });
    const page = fileOf(out, 'index.html');
    const data = dataOf(page);
    expect(data.aspect).toMatchObject({ w: 3440, h: 1440 });
    expect(data.aspect.fill).toEqual({ w: 2560, h: 1440, ...RANGE });
    expect(page).toContain('--pnx-w:3440;--pnx-h:1440');
    const css = fileOf(out, 'assets/deck.css');
    expect(css).toContain('@page{size:3440px 1440px;margin:0}');
    expect(css).toContain(FILL_RULE);
    expect(dataOf(fileOf(out, 'notes.html')).aspect.fill).toBeDefined();
  });

  it('takes density and typeScale from the deck, the option wins', () => {
    const roomy = { ...STARTER, meta: { ...STARTER.meta, density: 'roomy' as const } };
    const page = fileOf(mustRender(roomy, 'cyan-mint'), 'index.html');
    expect(page).toContain('data-stage-density="roomy"');
    expect(dataOf(page).aspect.fill).toMatchObject({ h: 1152 });
    const scaled = { ...STARTER, meta: { ...STARTER.meta, typeScale: 1.2 } };
    expect(dataOf(fileOf(mustRender(scaled, 'cyan-mint'), 'index.html')).aspect.fill).toMatchObject(
      { h: 1200 },
    );
    const option = fileOf(mustRender(scaled, 'cyan-mint', { typeScale: 0.8 }), 'index.html');
    expect(dataOf(option).aspect.fill).toMatchObject({ h: 1800 });
  });

  it('reads the shape from the deck before the theme, and an option wins over both', () => {
    const deck = { ...STARTER, meta: { ...STARTER.meta, aspect: '4:3' as const } };
    expect(fileOf(mustRender(deck, 'cyan-mint'), 'index.html')).toContain('data-aspect="4:3"');
    expect(fileOf(mustRender(deck, 'cyan-mint', { aspect: '16:9' }), 'index.html')).toContain(
      'data-aspect="16:9"',
    );
  });
});
