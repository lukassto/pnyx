// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { stageLimits, THRESHOLDS } from '../config/thresholds';
import { overlapArea } from '../collect/text-lines';
import type { Rule } from '../types';
import { contentTexts, finding, perSlide } from './finding';
import { bottom, inkBox, right, round } from './geometry';


export const overflow: Rule = {
  id: 'overflow',
  code: 'E_LINT_OVERFLOW',
  severity: 'error',
  tags: ['browser'],
  summary: 'Content is larger than the slide frame.',
  rationale:
    'The frame clips what does not fit, so text is cut off on screen and in the PDF. scrollHeight and scrollWidth show the hidden part.',
  fix: 'Split the slide, shorten the text or move detail into the notes. Never shrink the type.',
  check: (m) =>
    perSlide(m, (slide) => {
      const over = Math.max(slide.scrollHeight - slide.height, slide.scrollWidth - slide.width);
      return over > 1
        ? [finding(slide, `#s-${slide.id} .pnx-frame`, { measured: round(over), limit: 0 })]
        : [];
    }),
};

export const safeArea: Rule = {
  id: 'safe-area',
  code: 'E_LINT_OUTSIDE_SAFE_AREA',
  severity: 'error',
  tags: ['browser'],
  summary: 'Text or an image reaches into the slide margin.',
  rationale:
    'Screens round their corners and capture tools crop the edges. On the fill stage the safe area keeps 2 percent of the stage height free at every edge; a fixed frame for older projectors keeps 96 px at the sides and 80 px at the top and bottom. The footer is the only exception.',
  fix: 'Shorten the content so it stays inside the safe area.',
  variants: {
    short:
      'Move the element inward with margin or padding, the text is already short. A label that is only decoration can carry aria-hidden="true", which the lint skips.',
    media: 'Resize the image or graphic, or move it inward, so it stays inside the safe area.',
  },
  check: (m) => {
    const safe = stageLimits(m.stage);
    return perSlide(m, (slide) => {
      const items = [
        ...contentTexts(slide).map((t) => ({
          sel: t.sel,
          box: inkBox(t),
          variant: t.words < THRESHOLDS.font.bodyMinWords || t.role !== 'body' ? 'short' : '',
        })),
        ...slide.images
          .filter((i) => i.box.w < slide.width * 0.9 || i.box.h < slide.height * 0.9)
          .map((i) => ({ sel: i.sel, box: i.box, variant: 'media' })),
        ...(slide.graphics ?? []).map((g) => ({ sel: g.sel, box: g.box, variant: 'media' })),
      ];
      return items.flatMap(({ sel, box, variant }) => {
        const into = Math.max(
          safe.safeX - box.x,
          right(box) - (slide.width - safe.safeX),
          safe.safeY - box.y,
          bottom(box) - (slide.height - safe.safeY),
        );
        return into > 1
          ? [
              finding(slide, sel, {
                measured: round(into),
                limit: safe.safeY,
                ...(variant === '' ? {} : { variant }),
              }),
            ]
          : [];
      });
    });
  },
};

export const overlap: Rule = {
  id: 'overlap',
  code: 'E_LINT_TEXT_OVERLAP',
  severity: 'error',
  tags: ['browser'],
  summary: 'Two text blocks cover each other.',
  rationale: 'Overlapping text cannot be read. It usually means a block grew past its slot.',
  fix: 'Shorten the text or split the slide.',
  check: (m) =>
    perSlide(m, (slide) => {
      const texts = contentTexts(slide);
      return texts.flatMap((a, i) =>
        texts.slice(i + 1).flatMap((b) => {
          const [boxA, boxB] = [inkBox(a), inkBox(b)];
          const area = overlapArea(boxA, boxB);
          const smaller = Math.min(boxA.w * boxA.h, boxB.w * boxB.h);
          const shared = smaller === 0 ? 0 : area / smaller;
          return area >= THRESHOLDS.overlap.minArea && shared >= THRESHOLDS.overlap.minShare
            ? [finding(slide, a.sel, { measured: round(Math.sqrt(area)), limit: b.sel })]
            : [];
        }),
      );
    }),
};
