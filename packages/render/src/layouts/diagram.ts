// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, inlineToPlain, parseInline, sanitizeSvg, warningIssue } from '@pnyx/core';
import type { Issue, Slide } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, NONE, staticHtml, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import { drawFlow } from '../diagram/flow/index';
import { diagramArea } from '../diagram/request';
import { FLOW_CSS } from './diagram-flow-css';
import type { LayoutContext } from './context';
import { defineLayout } from './define';
import { head } from './parts';
import type { Layout } from './registry';

type DiagramSlide = Extract<Slide, { type: 'diagram' }>;

const plain = (value: string): string => inlineToPlain(parseInline(value).nodes);

/** Ids of Mermaid output start with `dgm`. Each slide gets its own prefix, so two diagrams never share a marker. */
const ROOT = 'dgm';
const claim = (svg: string, slide: string): string =>
  svg.replace(/(\bid="|url\(#)dgm/g, `$1s-${slide}--dg`);

interface Drawn {
  readonly svg: string | undefined;
  /** Width of the picture in its own units: a small diagram is not blown up past 1.25 times. */
  readonly width?: number;
  readonly issues: Issue[];
}

/** Wraps sanitized SVG in the slide's own root element. */
function frame(clean: string, slide: string, fit: string): { svg: string; width?: number } {
  const view = /viewBox="([\d.\s-]+)"/.exec(clean)?.[1] ?? '0 0 1728 600';
  const inner = clean.slice(clean.indexOf('>') + 1);
  const svg = `<svg class="pnx-diagram-svg" viewBox="${view}" preserveAspectRatio="${fit} meet">${inner}`;
  const width = Number(view.trim().split(/\s+/)[2]);
  return { svg: claim(svg, slide), ...(Number.isFinite(width) ? { width } : {}) };
}

/** A flowchart in the subset pnyx draws itself, sanitized like any other picture. */
function native(slide: DiagramSlide, ctx: LayoutContext): Drawn | undefined {
  const drawn = drawFlow(slide.source, diagramArea(slide, ctx.stage?.h ?? 1080));
  if (drawn === undefined) return undefined;
  const clean = sanitizeSvg(drawn.svg);
  if (clean.error !== undefined)
    return {
      svg: undefined,
      issues: [errorIssue('E_RENDER_DIAGRAM_UNSAFE', { detail: clean.error }, { path: 'source' })],
    };
  return { ...frame(clean.svg, slide.id, 'xMidYMid'), issues: [] };
}

/** The sanitized picture of a slide, or the reason there is none. */
function draw(slide: DiagramSlide, ctx: LayoutContext): Drawn {
  const own = native(slide, ctx);
  if (own !== undefined) return own;
  const raw = ctx.diagram?.(slide.id);
  if (raw === undefined)
    return {
      svg: undefined,
      issues: [
        warningIssue(
          'E_RENDER_DIAGRAM_NO_RENDERER',
          { detail: 'the build did not supply a picture.' },
          { path: 'source' },
        ),
      ],
    };
  const clean = sanitizeSvg(raw);
  if (clean.error !== undefined)
    return {
      svg: undefined,
      issues: [errorIssue('E_RENDER_DIAGRAM_UNSAFE', { detail: clean.error }, { path: 'source' })],
    };
  return { ...frame(clean.svg, slide.id, 'xMidYMin'), issues: [] };
}

function markup(slide: DiagramSlide, ctx: LayoutContext, drawn: Drawn): Html {
  const label = `${ctx.say('diagram')}${slide.title === undefined ? '' : `: ${plain(slide.title)}`}`;
  const id = `s-${slide.id}-`;
  return html`${head(slide.title)}
    <div class="pnx-body">
      <figure class="pnx-diagram-fig">
        <div class="pnx-diagram-box"${drawn.width === undefined ? NONE : html` style="max-width:${Math.round(drawn.width * 1.25)}px"`} role="img" aria-label="${text(label)}" aria-describedby="${text(id)}-src" ${anim('fade-in')}>
          ${drawn.svg === undefined ? html`<p class="pnx-diagram-missing">${text(ctx.say('diagramMissing'))}</p>` : staticHtml(drawn.svg)}
        </div>
        <pre id="${text(id)}-src" hidden>${text(slide.source)}</pre>
        ${slide.caption === undefined ? NONE : html`<figcaption class="pnx-caption" ${anim()}>${inline(slide.caption)}</figcaption>`}
      </figure>
    </div>`;
}

const base = defineLayout('diagram', {
  fields: ['title', 'source', 'caption'],
  css: `
.pnx-diagram .pnx-diagram-fig{width:100%;height:100%;min-height:0;display:flex;flex-direction:column;gap:20px}
.pnx-diagram .pnx-diagram-box{flex:1;min-height:0;width:100%;display:flex;justify-content:center;margin-inline:auto}
.pnx-diagram .pnx-diagram-svg{width:100%;height:100%;display:block;overflow:visible;font-family:var(--pnx-font-body)}
.pnx-diagram .pnx-diagram-missing{align-self:center;width:100%;padding:64px;text-align:center;border:2px dashed var(--pnx-line);border-radius:var(--pnx-radius-card);color:var(--pnx-muted)}
.pnx-diagram .pnx-caption{font-size:26px;color:var(--pnx-muted)}
${FLOW_CSS}`,
  render: (slide, ctx) => markup(slide, ctx, draw(slide, ctx)),
});

export const diagramLayout: Layout = {
  ...base,
  renderChecked: (slide, ctx) => {
    const drawn = draw(slide as DiagramSlide, ctx);
    return { html: markup(slide as DiagramSlide, ctx, drawn), issues: drawn.issues };
  },
};

/** The id prefix Mermaid puts on the elements of a diagram SVG. */
export const DIAGRAM_ID_ROOT = ROOT;
