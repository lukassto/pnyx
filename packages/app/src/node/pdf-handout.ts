// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { PDFDocument, PDFImage, PDFPage } from '@cantoo/pdf-lib';
import { FONT_MANIFEST } from '@pnyx/render';
import { ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { planHandout } from '../export/handout-plan';
import { pageSize } from '../export/handout-geometry';
import type { HandoutInput, HandoutResult } from '../ports';
import { clean, createTextEngine } from './pdf-text';
import type { TextEngine } from './pdf-text';
import { failed } from './pdf-lib-types';
import type { FkFont, Fontkit, PdfLib } from './pdf-lib-types';

const H = APP_DEFAULTS.handout;
const FONT_ID = 'inter';
const TONE = { ink: H.ink, muted: H.muted, frame: H.frame } as const;

const cleaned = (input: HandoutInput): HandoutInput => ({
  ...input,
  title: clean(input.title),
  slides: input.slides.map((s) => ({ ...s, title: clean(s.title), notes: clean(s.notes) })),
});

type Plan = ReturnType<typeof planHandout>;
type Item = Plan['pages'][number]['items'][number];
type Fonts = Parameters<typeof createTextEngine>[1];

/** Text outside the Helvetica character set is drawn from the outlines of the embedded font. */
async function loadOutline(
  input: HandoutInput,
  fonts: Fonts,
  loadFontkit: () => Promise<Fontkit | undefined>,
): Promise<Res<FkFont | undefined>> {
  const known = new Set(fonts.regular.getCharacterSet());
  const texts = [input.title, input.date ?? '', ...input.slides.flatMap((s) => [s.title, s.notes])];
  const plain = texts.every((t) =>
    Array.from(t.replaceAll('\n', '')).every((c) => known.has(c.codePointAt(0) ?? 0)),
  );
  if (plain) return ok(undefined);
  const fontkit = await loadFontkit();
  const meta = FONT_MANIFEST.find((f) => f.id === FONT_ID);
  if (fontkit === undefined || meta === undefined) return failWith('E_CLI_DEP_FONTKIT');
  return ok(fontkit.create(Buffer.from(meta.data, 'base64')));
}

async function embedImages(
  doc: PDFDocument,
  slides: HandoutInput['slides'],
): Promise<Map<number, PDFImage>> {
  const images = new Map<number, PDFImage>();
  for (const [i, slide] of slides.entries()) {
    if (slide.image === undefined) continue;
    images.set(
      i,
      slide.image.format === 'png'
        ? await doc.embedPng(slide.image.bytes)
        : await doc.embedJpg(slide.image.bytes),
    );
  }
  return images;
}

/** Draws one planned item. The plan counts y downwards from the top, PDF counts upwards, hence `flip`. */
function drawItem(
  lib: PdfLib,
  page: PDFPage,
  engine: TextEngine,
  images: Map<number, PDFImage>,
  item: Item,
  flip: (y: number) => number,
): void {
  if (item.kind === 'image') {
    const image = images.get(item.slide);
    if (image !== undefined)
      page.drawImage(image, { x: item.x, y: flip(item.y + item.h), width: item.w, height: item.h });
  } else if (item.kind === 'frame') {
    page.drawRectangle({
      x: item.x,
      y: flip(item.y + item.h),
      width: item.w,
      height: item.h,
      borderColor: lib.grayscale(H.frame),
      borderWidth: 0.5,
    });
  } else if (item.kind === 'rule') {
    page.drawLine({
      start: { x: item.x1, y: flip(item.y) },
      end: { x: item.x2, y: flip(item.y) },
      thickness: 0.5,
      color: lib.grayscale(TONE[item.tone]),
    });
  } else {
    const width = engine.measure(item.text, item.size, item.bold);
    // The anchor of centred and right-aligned text is its middle and its end.
    const x =
      item.align === 'center'
        ? item.x - width / 2
        : item.align === 'right'
          ? item.x - width
          : item.x;
    engine.draw(page, item.text, x, flip(item.y), item.size, TONE[item.tone], item.bold === true);
  }
}

/** Draws a handout from the plan of the pure layout module. */
export async function createHandout(
  lib: PdfLib,
  loadFontkit: () => Promise<Fontkit | undefined>,
  raw: HandoutInput,
): Promise<Res<HandoutResult>> {
  try {
    const input = cleaned(raw);
    const doc = await lib.PDFDocument.create();
    const fonts = {
      regular: await doc.embedFont(lib.StandardFonts.Helvetica),
      bold: await doc.embedFont(lib.StandardFonts.HelveticaBold),
    };
    const outline = await loadOutline(input, fonts, loadFontkit);
    if (!outline.ok) return outline;
    const engine = createTextEngine(lib, fonts, outline.value);
    const plan = planHandout(input, engine.measure);
    const size = pageSize(input.paper);
    const images = await embedImages(doc, input.slides);
    for (const planned of plan.pages) {
      const page = doc.addPage([size.w, size.h]);
      for (const item of planned.items)
        drawItem(lib, page, engine, images, item, (y) => size.h - y);
    }
    doc.setTitle(input.title);
    doc.setLanguage(input.lang);
    if (input.author !== undefined) doc.setAuthor(input.author);
    doc.setProducer(APP_DEFAULTS.pdf.producer);
    doc.setCreator(APP_DEFAULTS.pdf.producer);
    doc.setCreationDate(new Date(input.created));
    doc.setModificationDate(new Date(input.created));
    return ok({ bytes: await doc.save(), pages: plan.pages.length, truncated: plan.truncated });
  } catch (error) {
    return failed(error);
  }
}
