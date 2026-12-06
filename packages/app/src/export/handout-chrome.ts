// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import { fill } from '../messages/fill';
import type { HandoutInput } from '../ports';
import { contentBox, pageSize } from './handout-geometry';
import { fitText } from './text-wrap';
import type { Measure } from './text-wrap';
import type { DrawItem } from './handout-items';

const H = APP_DEFAULTS.handout;

/** Header with the deck title and the date, a rule below it, and the page number in the footer. */
export function chrome(
  input: Pick<HandoutInput, 'title' | 'date' | 'paper' | 'labels'>,
  n: number,
  total: number,
  measure: Measure,
): DrawItem[] {
  const { w, h } = pageSize(input.paper);
  const box = contentBox(input.paper);
  const right = w - H.margin;
  const dateWidth = input.date === undefined ? 0 : measure(input.date, H.footerPt) + H.gap;
  const baseline = H.margin + H.titlePt;
  const items: DrawItem[] = [
    {
      kind: 'text',
      x: H.margin,
      y: baseline,
      size: H.titlePt,
      bold: true,
      tone: 'ink',
      text: fitText(input.title, box.w - dateWidth, H.titlePt, measure),
    },
    {
      kind: 'rule',
      x1: H.margin,
      x2: right,
      y: H.margin + H.headerHeight - H.gap / 2,
      tone: 'frame',
    },
    {
      kind: 'text',
      x: w / 2,
      y: h - H.margin,
      size: H.footerPt,
      tone: 'muted',
      align: 'center',
      text: fill(input.labels.page, { n, total }),
    },
  ];
  if (input.date !== undefined)
    items.push({
      kind: 'text',
      x: right,
      y: baseline,
      size: H.footerPt,
      tone: 'muted',
      align: 'right',
      text: input.date,
    });
  return items;
}
