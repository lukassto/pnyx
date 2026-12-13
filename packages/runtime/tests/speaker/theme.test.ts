// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFS } from '../../src/speaker/logic/prefs';
import { applyFit, applyLook } from '../../src/speaker/theme';
import { memoryStorage } from '../helpers/fakes';

/** An app root of a given width. */
function appOf(width: number): HTMLElement {
  const app = document.createElement('div');
  Object.defineProperty(app, 'clientWidth', { configurable: true, get: () => width });
  return app;
}

const matchDark = (dark: boolean): void => {
  window.matchMedia = ((q: string) => ({ matches: dark, media: q })) as typeof window.matchMedia;
};

describe('the fit of the speaker page', () => {
  it('names the width class and scales the interface for each width', () => {
    const rows: [number, string, string][] = [
      [500, 'phone', '1.05'],
      [800, 'narrow', '0.94'],
      [1100, 'std', '0.94'],
      [1400, 'std', '1'],
      [1900, 'wide', '1.08'],
      [2500, 'ultra', '1.3'],
      [3200, 'ultra', '1.36'],
    ];
    for (const [w, fit, scale] of rows) {
      const app = appOf(w);
      applyFit(app, 'auto');
      expect([w, app.dataset.fit, app.style.getPropertyValue('--pnx-ui-scale')]).toEqual([
        w,
        fit,
        scale,
      ]);
    }
  });

  it('keeps a fixed display size and tells when the width class changed', () => {
    const app = appOf(1400);
    expect(applyFit(app, '1728')).toBe(false);
    expect(app.style.getPropertyValue('--pnx-ui-scale')).toBe('1.08');
    expect(applyFit(app, '1728')).toBe(false);
    Object.defineProperty(app, 'clientWidth', { configurable: true, get: () => 500 });
    expect(applyFit(app, '1280')).toBe(true);
  });
});

describe('the look of the speaker page', () => {
  it('follows the system for auto and remembers the last dark theme', () => {
    const storage = memoryStorage();
    const env = { win: window, doc: document, storage } as unknown as Parameters<
      typeof applyLook
    >[0];
    const app = appOf(1400);
    const root = document.documentElement;
    const look = (theme: 'auto' | 'paper' | 'midnight'): string | null => {
      applyLook(env, app, { ...DEFAULT_PREFS, theme }, 16, true);
      return root.getAttribute('data-pnx-ui-theme');
    };
    matchDark(true);
    expect(look('auto')).toBe('graphite');
    expect(look('midnight')).toBe('midnight');
    expect(look('auto')).toBe('midnight');
    matchDark(false);
    expect(look('auto')).toBe('paper');
    expect(look('paper')).toBe('paper');
    expect(app.dataset.motion).toBe('on');
  });

  it('survives a storage that throws and sets or clears the accent lightness', () => {
    const storage = {
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {
        throw new Error('x');
      },
      removeItem: () => undefined,
    };
    const env = { win: window, doc: document, storage } as unknown as Parameters<
      typeof applyLook
    >[0];
    const app = appOf(1400);
    matchDark(true);
    applyLook(env, app, { ...DEFAULT_PREFS, theme: 'auto' }, 16, false);
    expect(document.documentElement.getAttribute('data-pnx-ui-theme')).toBe('graphite');
    expect(app.dataset.motion).toBe('off');
    applyLook(env, app, { ...DEFAULT_PREFS, accent: { h: 10, c: 0.1, l: 0.5 } }, 16, true);
    expect(app.style.getPropertyValue('--pnx-ui-al')).toBe('0.5');
    applyLook(env, app, { ...DEFAULT_PREFS, accent: { h: 10, c: 0.1, l: null } }, 16, true);
    expect(app.style.getPropertyValue('--pnx-ui-al')).toBe('');
    applyLook(env, app, { ...DEFAULT_PREFS, cueStyle: 'line', cueIcons: false }, 16, true);
    expect(app.classList.contains('cues-line')).toBe(true);
    expect(app.classList.contains('cues-noicon')).toBe(true);
  });
});
