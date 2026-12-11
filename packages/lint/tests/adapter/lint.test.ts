import { describe, expect, it } from 'vitest';
import { createBrowserLint } from '../../src/adapter/lint';
import { BrowserUnavailableError } from '../../src/adapter/ports';
import type { BrowserPort, FsPort, PageSession } from '../../src/adapter/ports';
import { createPlaywrightPort } from '../../src/adapter/playwright';
import type { RawMeasurements } from '../../src/collect/raw';
import { decodePng, encodePng } from '../../src/png/codec';
import { rawText, slide, text } from '../fixtures/measure';
import { renderSource, STARTER_ASSETS, starterSource } from '../fixtures/render';

const raw = (): RawMeasurements => {
  return {
    stage: { w: 1920, h: 1080 },
    tokens: [],
    slides: [
      {
        ...slide({ id: 'one' }),
        texts: [
          rawText(text({ fontSize: 12, role: 'caption' }), [
            { x: 96, y: 200, w: 100, h: 20, c: 0 },
          ]),
        ],
      },
    ],
  };
};

const fakeFs = (written: string[]): FsPort => ({
  makeTempDir: () => Promise.resolve('/scratch'),
  write: (_dir, path) => {
    written.push(path);
    return Promise.resolve();
  },
  remove: () => {
    written.push('removed');
    return Promise.resolve();
  },
  url: (dir, path) => `file://${dir}/${path}`,
});

const png = encodePng({ width: 4, height: 4, data: new Uint8Array(64).fill(255) });

function fakeBrowser(opts: { fail?: Error } = {}): {
  port: BrowserPort;
  urls: string[];
  shots: string[];
} {
  const urls: string[] = [];
  const shots: string[] = [];
  const session = (): PageSession => ({
    evaluate: <T>(source: string) =>
      Promise.resolve(
        (source.includes("'section.pnx-slide'), (el)")
          ? ['one', 'two', 'three']
          : source.includes('scrollIntoView')
            ? {}
            : source.includes('getAnimations')
              ? { running: 0, selectors: [] }
              : raw()) as T,
      ),
    screenshot: (id, { hideText }) => {
      shots.push(`${id}:${String(hideText)}`);
      return Promise.resolve(png);
    },
    failures: () => [],
    close: () => Promise.resolve(),
  });
  return {
    urls,
    shots,
    port: {
      open: (url) => {
        urls.push(url);
        return opts.fail === undefined ? Promise.resolve(session()) : Promise.reject(opts.fail);
      },
      close: () => Promise.resolve(),
    },
  };
}

const output = renderSource(starterSource(), STARTER_ASSETS);

describe('createBrowserLint', () => {
  it('writes the files, measures in print mode and removes the folder', async () => {
    const written: string[] = [];
    const fake = fakeBrowser();
    const result = await createBrowserLint({ browser: fake.port, fs: fakeFs(written) }).lintDeck(
      output,
    );
    expect(result.ok).toBe(true);
    expect(written).toContain('index.html');
    expect(written.at(-1)).toBe('removed');
    // The default `fill` stage is measured at five windows, each in print mode and for motion.
    expect(fake.urls).toEqual(
      Array.from({ length: 5 }, () => [
        'file:///scratch/index.html?mode=print',
        'file:///scratch/index.html',
      ]).flat(),
    );
    expect(fake.shots).toEqual(Array.from({ length: 5 }, () => 'one:true'));
    if (result.ok) {
      expect(
        result.value.findings.some((f) => f.rule === 'min-font-size' && f.severity === 'error'),
      ).toBe(true);
    }
  });

  it('skips rules on request', async () => {
    const lint = createBrowserLint({ browser: fakeBrowser().port, fs: fakeFs([]) });
    const result = await lint.lintDeck(output, { skip: ['min-font-size'] });
    expect(result.ok && result.value.findings.some((f) => f.rule === 'min-font-size')).toBe(false);
  });

  it('returns an issue, not an exception, when the browser is missing', async () => {
    const written: string[] = [];
    const fake = fakeBrowser({ fail: new BrowserUnavailableError('no chromium') });
    const result = await createBrowserLint({ browser: fake.port, fs: fakeFs(written) }).lintDeck(
      output,
    );
    expect(result).toMatchObject({ ok: false, error: [{ code: 'E_LINT_BROWSER_UNAVAILABLE' }] });
    expect(written.at(-1)).toBe('removed');
  });

  it('returns a page failure for other errors', async () => {
    const result = await createBrowserLint({
      browser: fakeBrowser({ fail: new Error('boom') }).port,
      fs: fakeFs([]),
    }).lintDeck(output);
    expect(result).toMatchObject({ ok: false, error: [{ code: 'E_LINT_PAGE_FAILED' }] });
  });

  it('caps and scales screenshots', async () => {
    const lint = createBrowserLint({ browser: fakeBrowser().port, fs: fakeFs([]) });
    const result = await lint.screenshotSlides(output, { cap: 2, scale: 0.5 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.shots.map((s) => s.slide)).toEqual([1, 2]);
    expect(result.value.skipped).toEqual([3]);
    expect(decodePng(result.value.shots[0]?.png ?? new Uint8Array())?.width).toBe(2);
  });

  it('selects slides by number or id', async () => {
    const lint = createBrowserLint({ browser: fakeBrowser().port, fs: fakeFs([]) });
    const result = await lint.screenshotSlides(output, { slides: [3, 'one'] });
    expect(result.ok && result.value.shots.map((s) => s.id)).toEqual(['one', 'three']);
  });
});

describe('createPlaywrightPort', () => {
  it('explains how to install when Playwright is missing', async () => {
    const port = createPlaywrightPort({
      load: () => Promise.reject(new BrowserUnavailableError('Playwright is not installed.')),
    });
    await expect(
      port.open('file:///x', {
        viewport: { width: 1, height: 1 },
        reducedMotion: false,
        freeze: false,
      }),
    ).rejects.toThrow(/not installed/);
  });

  it('passes the executable path and channel from the environment', async () => {
    const seen: unknown[] = [];
    const port = createPlaywrightPort({
      env: {
        PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: '/bin/chrome',
        PLAYWRIGHT_CHROMIUM_CHANNEL: 'chrome',
      },
      load: () =>
        Promise.resolve({
          chromium: {
            launch: (o: unknown) => (seen.push(o), Promise.reject(new Error('stop\nmore'))),
          },
        } as never),
    });
    await expect(
      port.open('file:///x', {
        viewport: { width: 1, height: 1 },
        reducedMotion: false,
        freeze: false,
      }),
    ).rejects.toThrow(/stop.*playwright install/);
    expect(seen).toEqual([{ executablePath: '/bin/chrome', channel: 'chrome' }]);
  });
});
