// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { describeSanitizer } from '@pnyx/core';

const code = (items: readonly string[]): string => items.map((i) => `\`${i}\``).join(', ');
const cell = (text: string): string => text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

/** Common tags that are named as examples of what is not kept. Only those that really are removed show. */
const EXAMPLES = ['kbd', 'tfoot', 'caption', 'details', 'summary', 'abbr', 'cite', 'q', 'time'];

/** docs/reference/html-sanitizer.md, generated from the sanitizer's own allowlists. A test fails when it differs. */
export function renderSanitizerReference(): string {
  const r = describeSanitizer();
  const kept = new Set([...r.htmlTags, ...r.droppedWithContent]);
  const examples = EXAMPLES.filter((tag) => !kept.has(tag));
  const lines = [
    '# HTML sanitizer reference',
    '',
    'This page is generated from the allowlists of the sanitizer in `packages/core/src/sanitize`. Do not edit it by hand. The sanitizer cleans the HTML of `html` slides, layout templates and SVG icon packs at `trust: extended`. Whatever is not listed here is removed, and the build reports it as `E_TRUST_HTML_TAG`, `E_TRUST_HTML_ATTR` or `E_TRUST_HTML_STYLE`. The [trust levels](../how-to/trust-levels.md#known-limits-of-html-slides) page explains what that means for a deck.',
    '',
    '## Tags that are kept',
    '',
    `HTML: ${code(r.htmlTags)}.`,
    '',
    `SVG: ${code(r.svgTags)}.`,
    '',
    '## Tags that are removed',
    '',
    `These are removed together with everything inside them: ${code(r.droppedWithContent)}.`,
    '',
    `Every other tag is removed and its text stays, for example ${code(examples)}.`,
    '',
    '## Attributes',
    '',
    'An attribute that is not listed is removed with `E_TRUST_HTML_ATTR`. Attributes of SVG elements are matched in lower case and written in the case SVG needs.',
    '',
    '| Attribute | On | Accepts |',
    '| --- | --- | --- |',
    ...r.globalAttributes.map((a) => `| \`${a.name}\` | every HTML element | ${cell(a.accepts)} |`),
    ...r.tagAttributes.map((a) => `| \`${a.name}\` | \`${a.tag}\` | ${cell(a.accepts)} |`),
    ...r.svgAttributes.map((a) => `| \`${a.name}\` | SVG elements | ${cell(a.accepts)} |`),
    '',
    '## Style properties',
    '',
    `An inline \`style\` keeps these properties: ${code(r.styleProperties)}. A custom property that starts with \`--pnx-\` passes too. A value may use only a short list of functions (colour, calc, min, max, clamp, var, gradient, transform and filter functions) and never \`url()\`. A refused declaration is dropped alone and reported as \`E_TRUST_HTML_STYLE\`, the other declarations stay.`,
    '',
    'These properties have a value rule of their own, so a layout or an `html` slide can give each element its own number, colour or motion path for its CSS:',
    '',
    '| Property | Accepts |',
    '| --- | --- |',
    ...r.openStyle.map((o) => `| \`${cell(o.property)}\` | ${cell(o.accepts)} |`),
    '',
    '## Limits',
    '',
    '| Limit | Value |',
    '| --- | --- |',
    `| Characters of the HTML of one \`html\` slide | ${r.limits.maxHtml} |`,
    `| Characters the sanitizer reads at most | ${r.limits.maxInput} |`,
    `| Nesting depth | ${r.limits.maxDepth} |`,
    `| Characters of one attribute value | ${r.limits.maxAttrValue} |`,
    `| Declarations of one \`style\` | ${r.limits.maxStyleDeclarations} |`,
    '',
  ];
  return lines.join('\n');
}
