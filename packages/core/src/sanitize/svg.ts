// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { sanitizeHtml } from './html';

const D = DEFAULTS.visuals.diagram;

/** A cleaned SVG with what was removed. */
export interface SvgResult {
  /** One `<svg>` element with allowlisted elements and attributes only. */
  readonly svg: string;
  /** What was removed, as short texts such as `tag foreignobject`. */
  readonly removed: readonly string[];
  /** Set when the input was not one usable SVG. The svg is then empty. */
  readonly error?: string;
}

/**
 * Cleans an SVG that a tool made, such as a Mermaid diagram. It goes through the HTML sanitizer, so
 * script, style, foreignObject, event handlers, external references and hidden characters are gone.
 * The input must be one `<svg>` root. Anything outside it is removed, and an empty result with an
 * `error` tells the caller to refuse the diagram instead of drawing a broken one.
 */
export function sanitizeSvg(input: string): SvgResult {
  if (input.length > D.maxSvg)
    return { svg: '', removed: [], error: `${input.length} characters, the limit is ${D.maxSvg}` };
  const start = input.search(/<svg[\s>]/i);
  const end = input.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || end < start) return { svg: '', removed: [], error: 'no <svg> element' };
  const clean = sanitizeHtml(input.slice(start, end + 6), D.maxSvg, D.maxSvgDepth);
  const removed = clean.problems.map((p) => {
    if (p.code === 'E_TRUST_HTML_TAG') return `tag ${Object.values(p.params).join(' ')}`;
    const params = p.code === 'E_TRUST_HTML_STYLE' ? { ...p.params, attr: 'style' } : p.params;
    return `attribute ${[params.tag, params.attr, params.reason].filter(Boolean).join(' ')}`;
  });
  const svg = clean.html;
  if (!svg.startsWith('<svg') || !svg.endsWith('</svg>'))
    return { svg: '', removed, error: 'the markup is not one <svg> element' };
  return { svg, removed };
}
