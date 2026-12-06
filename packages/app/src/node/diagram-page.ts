// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
/// <reference lib="dom" />

/** What the page script gets: the Mermaid config, the source and the id root. */
export interface PageRequest {
  readonly config: Record<string, unknown>;
  readonly source: string;
  readonly id: string;
  readonly fontCss: string;
  readonly families: readonly string[];
}

/** Properties copied from computed style to presentation attributes, with the value that needs no attribute. */
export const INLINE_PROPS: readonly (readonly [string, string])[] = [
  ['fill', ''],
  ['stroke', ''],
  ['stroke-width', ''],
  ['stroke-dasharray', 'none'],
  ['stroke-linecap', 'butt'],
  ['stroke-linejoin', 'miter'],
  ['opacity', '1'],
  ['fill-opacity', '1'],
  ['stroke-opacity', '1'],
  ['font-size', ''],
  ['font-weight', '400'],
  ['font-style', 'normal'],
  ['text-anchor', 'start'],
  ['dominant-baseline', 'auto'],
];

/**
 * Runs inside the browser page, as a string made from `Function.prototype.toString`. It may only
 * touch its own arguments and browser globals (`mermaid` is loaded by the page). Draws one
 * diagram, then writes every computed paint and text property into the elements and drops the
 * `<style>` elements, so the SVG needs no stylesheet and keeps its look inside any page.
 */
export async function drawInPage(
  request: PageRequest,
  props: readonly (readonly [string, string])[],
): Promise<{ svg?: string; error?: string }> {
  const w = window as unknown as {
    mermaid: {
      initialize(config: unknown): void;
      parse(source: string): Promise<unknown>;
      render(id: string, source: string): Promise<{ svg: string }>;
    };
  };
  try {
    const style = document.createElement('style');
    style.textContent = request.fontCss;
    document.head.appendChild(style);
    await Promise.all(request.families.map((family) => document.fonts.load(`28px "${family}"`)));
    await document.fonts.ready;
    w.mermaid.initialize(request.config);
    await w.mermaid.parse(request.source);
    const drawn = await w.mermaid.render(request.id, request.source);
    const host = document.getElementById('host');
    if (host === null) return { error: 'The page has no host element.' };
    host.innerHTML = drawn.svg;
    const svg = host.querySelector('svg');
    if (svg === null) return { error: 'Mermaid returned no SVG.' };
    const shapes = 'path,rect,circle,ellipse,line,polyline,polygon,text,tspan';
    for (const el of Array.from(svg.querySelectorAll(shapes))) {
      const computed = getComputedStyle(el);
      for (const [name, plain] of props) {
        const value = computed.getPropertyValue(name).trim();
        if (value === '' || value === plain) continue;
        el.setAttribute(name, value);
      }
    }
    svg.querySelectorAll('style,[style]').forEach((el) => {
      if (el.tagName.toLowerCase() === 'style') el.remove();
      else el.removeAttribute('style');
    });
    const box = svg.getBoundingClientRect();
    if (svg.getAttribute('viewBox') === null)
      svg.setAttribute('viewBox', `0 0 ${Math.ceil(box.width)} ${Math.ceil(box.height)}`);
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    const out = new XMLSerializer().serializeToString(svg);
    host.innerHTML = '';
    document.getElementById(request.id)?.remove();
    document.getElementById(`d${request.id}`)?.remove();
    return { svg: out };
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    return { error: text.split('\n').slice(0, 3).join(' ') };
  }
}
