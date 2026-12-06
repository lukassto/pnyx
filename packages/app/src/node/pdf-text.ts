// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { PDFFont, PDFPage } from '@cantoo/pdf-lib';
import type { FkFont, PdfLib } from './pdf-lib-types';

/** Control characters other than the line feed would show as boxes or break a line. */
export const clean = (text: string): string => text.replace(/(?!\n)\p{Cc}/gu, ' ');

export interface TextEngine {
  measure: (text: string, size: number, bold?: boolean) => number;
  draw: (
    page: PDFPage,
    text: string,
    x: number,
    y: number,
    size: number,
    grey: number,
    bold: boolean,
  ) => void;
}

type Op = ReturnType<PdfLib['fill']>;

/** One path command as a PDF operator. Quadratic curves become cubic ones, which PDF has no quadratic form of. */
function segmentOp(lib: PdfLib, command: string, a: number[], cx: number, cy: number): Op {
  const at = (i: number): number => a[i] ?? 0;
  if (command === 'moveTo') return lib.moveTo(at(0), at(1));
  if (command === 'lineTo') return lib.lineTo(at(0), at(1));
  if (command === 'quadraticCurveTo') {
    const [qx, qy, ex, ey] = [at(0), at(1), at(2), at(3)];
    return lib.appendBezierCurve(
      cx + (2 / 3) * (qx - cx),
      cy + (2 / 3) * (qy - cy),
      ex + (2 / 3) * (qx - ex),
      ey + (2 / 3) * (qy - ey),
      ex,
      ey,
    );
  }
  if (command === 'bezierCurveTo')
    return lib.appendBezierCurve(at(0), at(1), at(2), at(3), at(4), at(5));
  return lib.closePath();
}

/** The filled outline of a text run as PDF operators, glyph by glyph at scale `size / unitsPerEm`. */
function outlineOps(
  lib: PdfLib,
  outline: FkFont,
  text: string,
  x: number,
  y: number,
  size: number,
  grey: number,
): Op[] {
  const run = outline.layout(text);
  const k = size / outline.unitsPerEm;
  const ops = [lib.pushGraphicsState(), lib.setFillingColor(lib.grayscale(grey))];
  let pen = x;
  run.glyphs.forEach((glyph, i) => {
    const at = run.positions[i];
    const gx = pen + (at?.xOffset ?? 0) * k;
    const gy = y + (at?.yOffset ?? 0) * k;
    let cx = 0;
    let cy = 0;
    for (const cmd of glyph.path.commands) {
      const a = cmd.args.map((v, n) => (n % 2 === 0 ? gx + v * k : gy + v * k));
      ops.push(segmentOp(lib, cmd.command, a, cx, cy));
      if (a.length >= 2) {
        cx = a[a.length - 2] ?? cx;
        cy = a[a.length - 1] ?? cy;
      }
    }
    pen += (at?.xAdvance ?? 0) * k;
  });
  ops.push(lib.fill(), lib.popGraphicsState());
  return ops;
}

/**
 * Text in two ways. Text that the standard PDF fonts can show (Latin with accents) is real PDF
 * text in Helvetica, so it stays selectable. Anything else, such as Cyrillic, is drawn as filled
 * outlines of the embedded font: the woff2 files of the repository cannot be embedded as font
 * streams, and fontkit cannot subset them, but it reads their outlines.
 */
export function createTextEngine(
  lib: PdfLib,
  fonts: { regular: PDFFont; bold: PDFFont },
  outline: FkFont | undefined,
): TextEngine {
  const known = new Set(fonts.regular.getCharacterSet());
  const encodable = (text: string): boolean =>
    Array.from(text).every((c) => known.has(c.codePointAt(0) ?? 0));
  const measureOutline = (font: FkFont, text: string, size: number): number =>
    (font.layout(text).positions.reduce((sum, p) => sum + p.xAdvance, 0) * size) / font.unitsPerEm;
  return {
    measure(text, size, bold = false) {
      if (outline !== undefined && !encodable(text)) return measureOutline(outline, text, size);
      return (bold ? fonts.bold : fonts.regular).widthOfTextAtSize(text, size);
    },
    draw(page, text, x, y, size, grey, bold) {
      if (text === '') return;
      if (outline === undefined || encodable(text)) {
        page.drawText(text, {
          x,
          y,
          size,
          font: bold ? fonts.bold : fonts.regular,
          color: lib.grayscale(grey),
        });
        return;
      }
      page.pushOperators(...outlineOps(lib, outline, text, x, y, size, grey));
    },
  };
}
