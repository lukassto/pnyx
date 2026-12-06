// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type {
  BrowserPort,
  HandoutInput,
  PageHandle,
  PdfOptions,
  PdfPort,
  ShotOptions,
} from '../ports';

export interface BrowserLog {
  urls: string[];
  pdfCalls: { screen: boolean; pages?: string | undefined }[];
  shots: (ShotOptions | undefined)[];
  closed: boolean;
}

export function fakeBrowser(): { port: BrowserPort; log: BrowserLog } {
  const log: BrowserLog = { urls: [], pdfCalls: [], shots: [], closed: false };
  const page: PageHandle = {
    goto: (url) => Promise.resolve(void log.urls.push(url)),
    settle: () => Promise.resolve(),
    screenshot: (options) => Promise.resolve((log.shots.push(options), new Uint8Array([1, 2, 3]))),
    pdf: (o) => Promise.resolve((log.pdfCalls.push(o), new Uint8Array([4, 5]))),
    evaluate: <T>() => Promise.resolve(undefined as T),
    close: () => Promise.resolve(),
  };
  const port: BrowserPort = {
    launch: () =>
      Promise.resolve(
        ok({
          newPage: () => Promise.resolve(page),
          close: () => Promise.resolve(void (log.closed = true)),
        }),
      ),
    probe: () => Promise.resolve({ playwright: true, chromium: true, detail: 'x' }),
  };
  return { port, log };
}

export function fakePdf(): {
  port: PdfPort;
  annotated: PdfOptions[];
  merged: number[];
  handouts: HandoutInput[];
} {
  const annotated: PdfOptions[] = [];
  const merged: number[] = [];
  const handouts: HandoutInput[] = [];
  const port: PdfPort = {
    available: () => Promise.resolve(true),
    merge: (parts) =>
      Promise.resolve((merged.push(parts.length), ok(new Uint8Array(parts.length)))),
    annotate: (pdf, o) => Promise.resolve((annotated.push(o), ok(pdf))),
    handout: (input) =>
      Promise.resolve(
        (handouts.push(input), ok({ bytes: new Uint8Array([7]), pages: 2, truncated: 1 })),
      ),
  };
  return { port, annotated, merged, handouts };
}
