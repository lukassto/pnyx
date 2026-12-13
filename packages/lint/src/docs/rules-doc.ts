// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import { RULES } from '../rules/index';

const cell = (text: string): string => text.replace(/\|/g, '\\|');

/** The lint rules reference page, generated from the rule table so it cannot drift. */
export function renderRulesDoc(): string {
  const lines = [
    '# Lint rules',
    '',
    `The browser lint renders every slide in Chromium, measures it and judges the numbers in Node. A deck on the fill stage, the default, is rendered at the windows ${THRESHOLDS.fillViewports.map(([w, h]) => `${w} x ${h}`).join(', ')}, a fixed frame at its own size. Each rule has a stable id, an error code from the [error codes](error-codes.md) and tags: \`browser\` needs the measurements of a rendered page, \`deterministic\` needs only text and numbers, \`llm\` marks checks that need judgement. Findings carry the slide, a selector, the measured value and the limit.`,
    '',
    'See [how to lint a deck](../how-to/lint-a-deck.md) for the commands and [design decisions](../explanation/design-decisions.md#lint-charts-and-diagrams) for the design.',
    '',
    'This page is generated from the rule table. Do not edit it by hand.',
    '',
    '| Rule | Code | Severity | Tags | What it checks and why | How to fix |',
    '| --- | --- | --- | --- | --- | --- |',
    ...RULES.map(
      (r) =>
        `| \`${r.id}\` | \`${r.code}\` | ${r.severity} | ${r.tags.join(', ')} | ${cell(`${r.summary} ${r.rationale}`)} | ${cell([r.fix, ...Object.values(r.variants ?? {})].join(' '))} |`,
    ),
    '',
    '## Waivers',
    '',
    'A text block inside an element with `aria-hidden="true"` is decoration and is left out of the text rules, so a watermark, a quote mark or a page tag does not need a rule off. Nothing else is waived per element. A run can leave a rule out with the `skip` option of `lintDeck` (a list of rule ids), see [how to lint a deck](../how-to/lint-a-deck.md#read-a-finding). A finding about a short label, tag or header cell has a fix hint of its own, which follows the general one in the cell above.',
  ];
  return `${lines.join('\n')}\n`;
}
