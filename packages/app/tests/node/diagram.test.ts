import { ok } from '@pnyx/core';
import { diagramKey } from '@pnyx/render';
import type { DiagramRequest } from '@pnyx/render';
import { describe, expect, it } from 'vitest';
import { createDiagramRenderer } from '../../src/node/diagram';
import { mermaidConfig } from '../../src/node/diagram-theme';
import type { BrowserPort, PageHandle } from '../../src/ports';
import { memoryFs } from '../../src/testing/memory-fs';

const tokens = {
  mode: 'dark',
  bg: '#06161b',
  bgAlt: '#0a1f26',
  surface: '#0d2630',
  ink: '#e8f7f5',
  muted: '#8fb3b5',
  dim: '#5c7f82',
  accent: '#2dd4bf',
  accentAlt: '#7dd3fc',
  good: '#4ade80',
  bad: '#f87171',
  line: '#17323a',
  fontBody: "'Inter',sans-serif",
  fontHeading: "'Inter',sans-serif",
} as const;
const request: DiagramRequest = {
  slide: 'flow',
  source: 'flowchart LR\n A --> B',
  kind: 'flowchart',
  tokens,
  size: { w: 1728, h: 600 },
  fonts: [],
};
const found = () => Promise.resolve({ script: '/m/mermaid.min.js', version: '12.3.0' });

function browser(evaluate: (expression: string) => unknown): {
  port: BrowserPort;
  opened: string[];
} {
  const opened: string[] = [];
  const page: PageHandle = {
    goto: (url) => Promise.resolve(void opened.push(url)),
    settle: () => Promise.resolve(),
    screenshot: () => Promise.resolve(new Uint8Array()),
    pdf: () => Promise.resolve(new Uint8Array()),
    evaluate: <T>(expression: string) => Promise.resolve(evaluate(expression) as T),
    close: () => Promise.resolve(),
  };
  return {
    opened,
    port: {
      launch: () =>
        Promise.resolve(
          ok({ newPage: () => Promise.resolve(page), close: () => Promise.resolve() }),
        ),
      probe: () => Promise.resolve({ playwright: true, chromium: true, detail: '' }),
    },
  };
}

const SVG =
  '<svg viewBox="0 0 10 10"><script>x()</script><text x="1" y="1" fill="rgb(1, 2, 3)">A</text></svg>';

describe('diagram renderer', () => {
  it('draws in the page, sanitizes the picture and caches it by key', async () => {
    const fs = memoryFs();
    const b = browser(() => ({ svg: SVG }));
    const drawer = createDiagramRenderer({ browser: b.port, fs, from: '/project', locate: found });
    const result = await drawer.draw([request]);
    expect(result.ok && result.value.get('flow')).toContain('<text');
    expect(result.ok && result.value.get('flow')).not.toContain('<script');
    const key = diagramKey(request, 'mermaid 12.3.0 pnyx-1');
    expect(fs.files.has(`.pnyx/cache/diagrams/${key}.svg`)).toBe(true);
    // A second run is served from the cache and never opens a page.
    const again = browser(() => ({ error: 'must not run' }));
    const cached = await createDiagramRenderer({
      browser: again.port,
      fs,
      from: '/project',
      locate: found,
    }).draw([request]);
    expect(cached.ok && cached.value.get('flow')).toContain('<text');
    expect(again.opened).toEqual([]);
  });

  it('reports a Mermaid error with the slide path', async () => {
    const b = browser(() => ({ error: 'Parse error on line 2' }));
    const result = await createDiagramRenderer({
      browser: b.port,
      fs: memoryFs(),
      from: '/p',
      locate: found,
    }).draw([request]);
    expect(!result.ok && result.error[0]).toMatchObject({
      code: 'E_RENDER_DIAGRAM_FAILED',
      path: 'source',
    });
    expect(!result.ok && result.error[0]?.message).toContain('Parse error');
  });

  it('refuses a picture that is not an svg', async () => {
    const b = browser(() => ({ svg: '<div>x</div>' }));
    const result = await createDiagramRenderer({
      browser: b.port,
      fs: memoryFs(),
      from: '/p',
      locate: found,
    }).draw([request]);
    expect(!result.ok && result.error[0]?.code).toBe('E_RENDER_DIAGRAM_UNSAFE');
  });

  it('names the install step when mermaid is missing', async () => {
    const b = browser(() => ({ svg: SVG }));
    const result = await createDiagramRenderer({
      browser: b.port,
      fs: memoryFs(),
      from: '/p',
      locate: () => Promise.resolve(undefined),
    }).draw([request]);
    expect(!result.ok && result.error[0]).toMatchObject({ code: 'E_RENDER_DIAGRAM_NO_RENDERER' });
    expect(!result.ok && result.error[0]?.fix).toContain('mermaid');
    expect(b.opened).toEqual([]);
  });
});

describe('mermaid configuration', () => {
  it('is strict, label-free of HTML, deterministic and takes colours from the tokens', () => {
    const config = mermaidConfig(tokens);
    expect(config).toMatchObject({
      securityLevel: 'strict',
      htmlLabels: false,
      deterministicIds: true,
      theme: 'base',
    });
    const vars = config.themeVariables as Record<string, string>;
    expect(vars.background).toBe('#06161b');
    expect(vars.primaryBorderColor).toBe('#2dd4bf');
    expect(vars.pie1).toBe('#2dd4bf');
    expect(JSON.stringify(config)).toBe(JSON.stringify(mermaidConfig(tokens)));
  });
});
