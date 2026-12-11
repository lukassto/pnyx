// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { codeText, inline, localRef, paragraph, plain, url } from './primitives';
import { frameFields } from './slides-visual';

const T = DEFAULTS.text;
const W = DEFAULTS.words;
const I = DEFAULTS.items;

const slideTitle = inline(T.title, W.title);

/** Field shapes of the simple slide types. Key order here is the canonical order in deck.md. */
export const titleShape = {
  title: slideTitle,
  subtitle: inline(T.subtitle, W.subtitle).optional(),
  kicker: inline(T.kicker).optional(),
  author: inline(T.author).optional(),
  date: plain(T.short).optional(),
};

/** A divider between parts of the talk. */
export const sectionShape = {
  title: slideTitle,
  kicker: inline(T.kicker).optional(),
  text: inline(T.subtitle, W.subtitle).optional(),
};

/** One sentence, big. */
export const statementShape = {
  text: paragraph(T.statement, W.statement),
  kicker: inline(T.kicker).optional(),
};

/** A big number with a label, such as "92%" and "of talks run over". */
export const statShape = {
  value: plain(T.statValue),
  label: inline(T.label * 2, W.statLabel),
  kicker: inline(T.kicker).optional(),
};

/** The parts of the talk as a list. */
export const agendaShape = {
  title: slideTitle.optional(),
  items: z
    .array(inline(T.label * 2, W.agendaItem))
    .min(I.agenda.min)
    .max(I.agenda.max),
};

/** A quotation with its source. */
export const quoteShape = {
  text: paragraph(T.quote, W.quote),
  author: inline(T.author).optional(),
  source: inline(T.meta).optional(),
};

/** One card next to a code listing that explains a line or a few lines. */
const callout = z.strictObject({
  /** Lines the card is about: `6`, `8,14` or `20-22`. The schema checks they exist in the code. */
  lines: z.string().min(1).max(30),
  title: inline(T.calloutTitle, W.calloutTitle),
  text: inline(T.calloutText, W.calloutText),
});

/** A code listing with optional line highlights and callout cards. */
export const codeShape = {
  title: slideTitle.optional(),
  language: z.string().regex(/^[a-z0-9][a-z0-9+#.-]{0,19}$/),
  /** File name in the panel bar, such as `deployment.yaml`. */
  filename: plain(T.codeFilename).optional(),
  code: codeText,
  caption: inline(T.caption, W.caption).optional(),
  /** Line numbers to mark, or a step spec such as `1-3|5|7-9` that highlights one group per build step. */
  highlight: z
    .union([z.array(z.number().int().min(1)).max(I.highlightLines), z.string().min(1).max(60)])
    .optional(),
  /** Cards on the right, each tied to its lines, which the panel highlights. */
  callouts: z.array(callout).min(1).max(I.callouts.max).optional(),
};

/** A QR code for an address. */
export const qrShape = {
  title: slideTitle.optional(),
  url,
  caption: inline(T.caption, W.caption).optional(),
};

/** A short headline and one address, as a link, as a QR code, or both. */
export const closingShape = {
  title: inline(T.title, W.closingHeadline),
  text: inline(T.subtitle, W.subtitle).optional(),
  url: url.optional(),
  qr: z.boolean().optional(),
};

const imageItem = z.strictObject({
  src: localRef,
  alt: plain(T.alt),
  caption: inline(T.caption, W.caption).optional(),
  ...frameFields,
});

/** One or more images, with alt text and an optional caption each. */
export const imageShape = {
  title: slideTitle.optional(),
  images: z.array(imageItem).min(I.images.min).max(I.images.max),
  ...frameFields,
};
