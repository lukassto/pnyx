import { afterAll, describe, expect, it } from 'vitest';
import { parseDeck } from '@pnyx/core';
import { renderDeck, resolveTheme } from '@pnyx/render';
import type { RenderOutput } from '@pnyx/render';
import { createBrowserLint, createNodeFs, createPlaywrightPort } from '../../src/index';
import { decodePng } from '../../src/png/codec';
import { composeSheet } from '../../src/png/sheet';
import { badDeckSource, LOW_CONTRAST } from '../fixtures/bad-deck';
import { renderSource, STARTER_ASSETS, starter } from '../fixtures/render';

// One real Chromium for the whole file. Each test lints or photographs a deck once.
const browser = createPlaywrightPort({ env: process.env });
const lint = createBrowserLint({ browser, fs: createNodeFs() });
afterAll(() => browser.close());

function renderBad(): RenderOutput {
  const parsed = parseDeck(badDeckSource());
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  const theme = resolveTheme('cyan-mint', LOW_CONTRAST);
  if (!theme.ok) throw new Error('theme');
  const out = renderDeck({ deck: parsed.value.deck, theme: theme.value });
  if (!out.ok) throw new Error(JSON.stringify(out.error));
  return out.value;
}

/** The starter output with markup added to its first slide, to trigger rules the schema forbids. */
function broken(): RenderOutput {
  const base = starter();
  const inject = [
    '<p data-presenter style="position:absolute;left:10px;top:10px;font-size:12px">Notes: \u{1F389} hello</p>',
    '<img src="images/missing.png" alt="" style="position:absolute;left:96px;top:600px;width:300px;height:200px">',
    '<div data-custom id="pnx-notes-root" class="pnx-card"><script>eval("1")</script></div>',
  ].join('');
  const files = base.files.map((file) =>
    file.path === 'index.html'
      ? {
          ...file,
          content: String(file.content)
            .replace(/(<div class="pnx-frame">)/, `$1${inject}`)
            .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, ''),
        }
      : file,
  );
  return { ...base, files };
}

// Each slide is photographed once, about 0.2 s on a laptop. The starter has 21 slides on a canvas of
// 2560 units, and a CI runner that shares two cores with the other browser tests needs ten times that.
describe('lint in Chromium', { timeout: 150_000 }, () => {
  it('finds no error in the starter deck', async () => {
    // One window keeps the run short; the examples test lints the starter at every reference window.
    const result = await lint.lintDeck(starter(), {
      assets: STARTER_ASSETS,
      viewports: [[1728, 1117]],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.slides).toBeGreaterThan(10);
    expect(result.value.findings.filter((f) => f.severity === 'error')).toEqual([]);
  });

  it('finds the expected problems in a deck at the limits with wrong contrast', async () => {
    // One window is enough for markup problems, which do not depend on the window's shape.
    const result = await lint.lintDeck(renderBad(), { viewports: [[1728, 1117]] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const rules = new Set(result.value.findings.map((f) => f.rule));
    expect(rules).toContain('contrast');
    expect(rules).toContain('repeated-layout');
    expect(rules).toContain('notes-length');
    expect(rules).toContain('notes-pace');
    const contrast = result.value.findings.find((f) => f.rule === 'contrast');
    expect(contrast).toMatchObject({ code: 'E_LINT_LOW_CONTRAST', severity: 'error' });
    expect(Number(contrast?.measured)).toBeLessThan(3);
  });

  it('finds markup problems that the schema cannot produce', async () => {
    const result = await lint.lintDeck(broken(), {
      assets: STARTER_ASSETS,
      viewports: [[1728, 1117]],
    });
    expect(JSON.stringify(result.ok ? '' : result.error)).toBe('""');
    if (!result.ok) return;
    const rules = new Set(result.value.findings.map((f) => f.rule));
    for (const id of [
      'min-font-size',
      'presenter-text',
      'emoji',
      'asset-missing',
      'reserved-name',
      'custom-code',
      'csp-missing',
      'safe-area',
    ]) {
      expect(rules, id).toContain(id);
    }
  });

  it('takes the same screenshot twice, byte for byte', async () => {
    const options = { slides: [1, 6], cap: 2 } as const;
    const a = await lint.screenshotSlides(starter(), { ...options, assets: STARTER_ASSETS });
    const b = await lint.screenshotSlides(starter(), { ...options, assets: STARTER_ASSETS });
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(a.value.shots).toHaveLength(2);
    a.value.shots.forEach((shot, i) => {
      expect(
        Buffer.from(shot.png).equals(Buffer.from(b.value.shots[i]?.png ?? new Uint8Array())),
      ).toBe(true);
    });
    const raster = decodePng(a.value.shots[0]?.png ?? new Uint8Array());
    expect([raster?.width, raster?.height]).toEqual([2560, 1440]);
  });

  it('builds a contact sheet from real screenshots', async () => {
    const shots = await lint.screenshotSlides(renderSource(badDeckSource(), {}), { scale: 0.25 });
    expect(shots.ok).toBe(true);
    if (!shots.ok) return;
    const sheet = decodePng(
      composeSheet(
        shots.value.shots.map((s) => s.png),
        { columns: 2, cellWidth: 480 },
      ),
    );
    expect(sheet?.width).toBeGreaterThan(960);
  });
});
