// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { checkLayerOn, slideLayers } from './design';
import { customShape, htmlShape, lookShape } from './extend';
import { addCustom, inline, notesText, slideId, unit } from './primitives';
import { chartShape, checkChart, checkDiagram, diagramShape, langTag } from './slides-visual';
import { parseHighlightSpec, highestLine } from '../text/highlight-spec';
import type { IssueSink, SlideId } from './primitives';
import {
  agendaShape,
  closingShape,
  codeShape,
  imageShape,
  qrShape,
  quoteShape,
  sectionShape,
  statShape,
  statementShape,
  titleShape,
} from './slides-a';
import { checkDemo, checkVideo, demoShape, videoShape } from './slides-media';
import { sceneShape } from './scene';
import { checkScene } from './scene-check';
import {
  cardsShape,
  checkCards,
  checkSteps,
  checkTable,
  compareShape,
  linksShape,
  stepsShape,
  tableShape,
  timelineShape,
} from './slides-b';

const S = DEFAULTS.slide;

const pointer = z.strictObject({ x: unit, y: unit });
const mark = z.strictObject({
  x: unit,
  y: unit,
  w: unit,
  h: unit,
  label: inline(DEFAULTS.text.short).optional(),
});

/** Fields every slide has, after the type-specific ones. Order is canonical. */
const commonShape = {
  /** BCP 47 tag of this slide when it differs from the deck: hyphenation and screen readers use it. */
  lang: langTag.optional(),
  notes: notesText(S.maxNotesLength).optional(),
  timing: z.number().int().min(S.minTimingSeconds).max(S.maxTimingSeconds).optional(),
  pointer: pointer.optional(),
  marks: z.array(mark).max(S.maxMarks).optional(),
  ...lookShape,
  /** Pictures behind this slide only, in place of the theme's layers. `none` shows none. */
  layers: slideLayers
    .superRefine((value, ctx) => {
      checkLayerOn(value, allTypes(), ctx);
    })
    .optional(),
};

/** Every slide type name, read when a deck is checked, after the lists below exist. */
const allTypes = (): string[] => [...SLIDE_TYPES, ...EXTENDED_SLIDE_TYPES];

/** Type-specific field shapes by slide type, the single list that drives the union and the docs. */
export const SLIDE_SHAPES = {
  title: titleShape,
  section: sectionShape,
  agenda: agendaShape,
  statement: statementShape,
  stat: statShape,
  cards: cardsShape,
  compare: compareShape,
  steps: stepsShape,
  table: tableShape,
  timeline: timelineShape,
  quote: quoteShape,
  code: codeShape,
  image: imageShape,
  chart: chartShape,
  diagram: diagramShape,
  links: linksShape,
  qr: qrShape,
  video: videoShape,
  demo: demoShape,
  scene: sceneShape,
  closing: closingShape,
} as const;

/** Slide types that need the `extended` trust level: raw HTML and project layouts. */
const EXTENDED_SHAPES = { html: htmlShape, custom: customShape } as const;

/** A slide type available at every trust level. */
export type SlideType = keyof typeof SLIDE_SHAPES;
/** A slide type that needs the `extended` trust level. */
export type ExtendedSlideType = keyof typeof EXTENDED_SHAPES;
/** The built-in types. `EXTENDED_SLIDE_TYPES` are listed apart so strict decks stay unchanged. */
export const SLIDE_TYPES = Object.keys(SLIDE_SHAPES) as SlideType[];
/** The names of the extended slide types. */
export const EXTENDED_SLIDE_TYPES = Object.keys(EXTENDED_SHAPES) as ExtendedSlideType[];

const withCommon = <T extends z.ZodRawShape, K extends SlideType | ExtendedSlideType>(
  type: K,
  shape: T,
) => z.strictObject({ type: z.literal(type), id: slideId.optional(), ...shape, ...commonShape });

const checkCode = (
  value: { code: string; highlight?: number[] | string | undefined },
  ctx: IssueSink,
): void => {
  const count = value.code.replace(/\n$/, '').split('\n').length;
  const { highlight } = value;
  if (typeof highlight === 'string') {
    const spec = parseHighlightSpec(highlight);
    if (!spec.ok) addCustom(ctx, 'E_SCHEMA_HIGHLIGHT_SPEC', { reason: spec.reason }, ['highlight']);
    else if (highestLine(spec.groups) > count)
      addCustom(ctx, 'E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE', { line: highestLine(spec.groups), count }, [
        'highlight',
      ]);
    return;
  }
  highlight?.forEach((line, index) => {
    if (line > count)
      addCustom(ctx, 'E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE', { line, count }, ['highlight', index]);
  });
};

/** Every slide shape, picked by `type`. */
export const SlideSchema = z.discriminatedUnion('type', [
  withCommon('title', titleShape),
  withCommon('section', sectionShape),
  withCommon('agenda', agendaShape),
  withCommon('statement', statementShape),
  withCommon('stat', statShape),
  withCommon('cards', cardsShape).superRefine(checkCards),
  withCommon('compare', compareShape),
  withCommon('steps', stepsShape).superRefine(checkSteps),
  withCommon('table', tableShape).superRefine(checkTable),
  withCommon('timeline', timelineShape),
  withCommon('quote', quoteShape),
  withCommon('code', codeShape).superRefine(checkCode),
  withCommon('image', imageShape),
  withCommon('chart', chartShape).superRefine(checkChart),
  withCommon('diagram', diagramShape).superRefine(checkDiagram),
  withCommon('links', linksShape),
  withCommon('qr', qrShape),
  withCommon('video', videoShape).superRefine(checkVideo),
  withCommon('demo', demoShape).superRefine(checkDemo),
  withCommon('scene', sceneShape).superRefine(checkScene),
  withCommon('closing', closingShape),
  withCommon('html', htmlShape),
  withCommon('custom', customShape),
]);

/** A slide as written by a person or an agent: id and notes may be missing. */
export type SlideInput = z.input<typeof SlideSchema>;

type WithIdentity<T> = T extends unknown
  ? Omit<T, 'id' | 'notes'> & { id: SlideId; notes: string }
  : never;

/** A slide after normalisation: id and notes are always set. */
export type Slide = WithIdentity<z.output<typeof SlideSchema>>;

/** Field names of a slide type in canonical order, `type` and `id` first. Used by the serializer. */
export function slideKeyOrder(type: SlideType | ExtendedSlideType): string[] {
  const shape = type === 'html' || type === 'custom' ? EXTENDED_SHAPES[type] : SLIDE_SHAPES[type];
  return ['type', 'id', ...Object.keys(shape), ...Object.keys(commonShape)];
}
