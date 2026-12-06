import { createHash } from 'node:crypto';
import { DIAGRAM_PALETTE as PALETTE, FALLBACK_COLOUR } from '../config/diagram-palette.ts';
import { extractMermaid, plainLabel } from '../../../scripts/diagrams-lib.mjs';

/** Part of every cache key: raise it when the Mermaid config or the post-processing changes the picture. */
export const DIAGRAM_RECIPE = 'pnyx-site-1';

export type DiagramMode = 'light' | 'dark';

/** One diagram as stored in the cache and shown on a page: a sanitised SVG per colour mode. */
export interface DiagramEntry {
  recipe: string;
  mermaid: string;
  light: string;
  dark: string;
}

export const diagramKey = (source: string): string =>
  createHash('sha256').update(`${DIAGRAM_RECIPE}\n${source}`).digest('hex');

const FONT = 'Geist, system-ui, sans-serif';

/** Mermaid configuration of one colour mode. The `base` theme takes every colour from `themeVariables`. */
export function mermaidConfig(mode: DiagramMode): Record<string, unknown> {
  const p = PALETTE[mode];
  const c = (name: string): string => p[name] ?? FALLBACK_COLOUR;
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    htmlLabels: false,
    deterministicIds: true,
    deterministicIDSeed: 'pnx',
    logLevel: 'fatal',
    fontFamily: FONT,
    themeVariables: {
      fontFamily: FONT,
      fontSize: '15px',
      background: c('surface'),
      textColor: c('ink'),
      primaryColor: c('box'),
      primaryTextColor: c('ink'),
      primaryBorderColor: c('edge'),
      secondaryColor: c('cluster'),
      tertiaryColor: c('cluster'),
      lineColor: c('line'),
      mainBkg: c('box'),
      nodeBorder: c('edge'),
      nodeTextColor: c('ink'),
      clusterBkg: c('cluster'),
      clusterBorder: c('frame'),
      titleColor: c('ink'),
      edgeLabelBackground: c('surface'),
      noteBkgColor: c('cluster'),
      noteTextColor: c('ink'),
      noteBorderColor: c('frame'),
      actorBkg: c('box'),
      actorBorder: c('edge'),
      actorTextColor: c('ink'),
      actorLineColor: c('line'),
      signalColor: c('ink'),
      signalTextColor: c('ink'),
      labelBoxBkgColor: c('box'),
      labelBoxBorderColor: c('frame'),
      labelTextColor: c('ink'),
      loopTextColor: c('ink'),
      activationBkgColor: c('cluster'),
      activationBorderColor: c('edge'),
      transitionColor: c('line'),
      transitionLabelColor: c('ink'),
      stateBkg: c('box'),
      stateLabelColor: c('ink'),
      labelColor: c('ink'),
    },
    flowchart: { htmlLabels: false, curve: 'basis', nodeSpacing: 36, rankSpacing: 44, padding: 12, useMaxWidth: false },
    sequence: { useMaxWidth: false, mirrorActors: true },
    state: { useMaxWidth: false },
  };
}

/** The `<svg>` with its natural width as an attribute and no fixed height, so CSS can shrink it. */
const svgWidth = (svg: string): number | undefined => {
  const w = /^<svg\b[^>]*\sviewBox="[-\d.]+ [-\d.]+ ([\d.]+) [-\d.]+"/.exec(svg)?.[1];
  return w === undefined ? undefined : Math.ceil(Number(w));
};

export function fitSvg(svg: string): string {
  const open = /^<svg\b[^>]*>/.exec(svg)?.[0];
  const width = svgWidth(svg);
  if (open === undefined || width === undefined) return svg;
  const next = open.replace(/\s(?:width|height)="[^"]*"/g, '').replace(/^<svg/, `<svg width="${width}"`);
  return next + svg.slice(open.length);
}

const escapeAttr = (text: string): string => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Shows the SVG of the active theme only. Starlight sets `data-theme` on the root element. */
const DIAGRAM_STYLE =
  '<style>.pnyx-diagram{margin:1.5rem 0;padding:1rem;overflow-x:auto;border:1px solid var(--border-subtle);border-radius:12px;background:var(--code-bg)}' +
  // On a phone a wide diagram scrolls inside its frame instead of shrinking its text below reading size.
  '.pnyx-diagram svg{display:block;margin:0 auto;max-width:100%;min-width:min(var(--pd-w,30rem),30rem);height:auto}' +
  '.pnyx-diagram .pd-dark{display:none}' +
  ':root[data-theme="dark"] .pnyx-diagram .pd-light{display:none}' +
  ':root[data-theme="dark"] .pnyx-diagram .pd-dark{display:block}</style>';

/**
 * The HTML that replaces a Mermaid block: both colour modes, one hidden by CSS. One line without a
 * blank line, so Markdown keeps it as a single HTML block. The label is the description paragraph.
 */
export function figureHtml(entry: DiagramEntry, label: string): string {
  const name = escapeAttr(label === '' ? 'Diagram' : label);
  const one = (mode: DiagramMode): string =>
    `<div class="pd-${mode}" role="img" aria-label="${name}" style="--pd-w:${svgWidth(entry[mode]) ?? 480}px">${fitSvg(entry[mode]).replace(/\n+/g, ' ')}</div>`;
  return `<figure class="pnyx-diagram" data-pagefind-ignore>${one('light')}${one('dark')}</figure>`;
}

/**
 * Replaces every ```mermaid block that has a cached picture by its figure. A block without one stays
 * a code block and `warn` says why. Blocks are replaced from the end, so line numbers stay valid.
 */
export function applyDiagrams(
  markdown: string,
  lookup: (key: string) => DiagramEntry | undefined,
  warn: (message: string) => void = () => undefined,
): string {
  const lines = markdown.split('\n');
  let drawn = 0;
  const blocks = extractMermaid(markdown);
  for (const block of [...blocks].reverse()) {
    const entry = lookup(diagramKey(block.source));
    if (entry === undefined) {
      warn(`the Mermaid block at line ${block.line} has no rendered picture and stays a code block (run pnpm --filter pnyx-site render:diagrams)`);
      continue;
    }
    lines.splice(block.line - 1, block.endLine - block.line + 1, figureHtml(entry, plainLabel(block.after)));
    drawn += 1;
  }
  if (drawn === 0) return markdown;
  const first = lines.findIndex((line) => line.startsWith('<figure class="pnyx-diagram"'));
  lines.splice(first, 0, DIAGRAM_STYLE, '');
  return lines.join('\n');
}
