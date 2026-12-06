import { describe, expect, it, vi } from 'vitest';
import { DIAGRAM_RECIPE, applyDiagrams, diagramKey, figureHtml, fitSvg, mermaidConfig } from '../src/lib/docs-diagrams.ts';
import type { DiagramEntry } from '../src/lib/docs-diagrams.ts';

const entry: DiagramEntry = {
  recipe: DIAGRAM_RECIPE,
  mermaid: '0.0.0',
  light: '<svg width="100%" height="50" viewBox="0 0 200 50"><text>light</text></svg>',
  dark: '<svg viewBox="0 0 200 50">\n<text>dark</text></svg>',
};
const doc = 'Intro.\n\n```mermaid\nflowchart TD\n  A --> B\n```\n\nA diagram of A and B.\n\n```ts\nconst x = 1;\n```\n';

describe('fitSvg', () => {
  it('sets the natural width and drops the fixed size', () => {
    expect(fitSvg(entry.light)).toBe('<svg width="200" viewBox="0 0 200 50"><text>light</text></svg>');
  });
  it('keeps an SVG without a viewBox as it is', () => {
    expect(fitSvg('<svg width="9"></svg>')).toBe('<svg width="9"></svg>');
  });
});

describe('figureHtml', () => {
  it('holds both colour modes in one line, labelled with the description', () => {
    const html = figureHtml(entry, 'A "quoted" <b>');
    expect(html).not.toContain('\n');
    expect(html).toContain('class="pd-light"');
    expect(html).toContain('class="pd-dark"');
    expect(html).toContain('aria-label="A &quot;quoted&quot; &lt;b>"');
  });
});

describe('applyDiagrams', () => {
  it('replaces a Mermaid block and adds the style once', () => {
    const out = applyDiagrams(doc, () => entry);
    expect(out).not.toContain('```mermaid');
    expect(out.match(/<style>/g)).toHaveLength(1);
    expect(out).toContain('<figure class="pnyx-diagram"');
    expect(out).toContain('A diagram of A and B.');
    expect(out).toContain('```ts');
  });
  it('keeps the block and warns when no picture is cached', () => {
    const warn = vi.fn();
    expect(applyDiagrams(doc, () => undefined, warn)).toBe(doc);
    expect(warn).toHaveBeenCalledOnce();
  });
  it('looks the picture up by the hash of the source', () => {
    const lookup = vi.fn(() => entry);
    applyDiagrams(doc, lookup);
    expect(lookup).toHaveBeenCalledWith(diagramKey('flowchart TD\n  A --> B'));
  });
});

describe('diagramKey and mermaidConfig', () => {
  it('differs by source and is stable', () => {
    expect(diagramKey('a')).toBe(diagramKey('a'));
    expect(diagramKey('a')).not.toBe(diagramKey('b'));
  });
  it('gives each mode its own colours and no client-side script settings', () => {
    const light = JSON.stringify(mermaidConfig('light'));
    expect(light).not.toBe(JSON.stringify(mermaidConfig('dark')));
    expect(mermaidConfig('dark')).toMatchObject({ securityLevel: 'strict', htmlLabels: false });
  });
});
