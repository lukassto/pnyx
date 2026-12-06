// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { deflateSync, inflateSync } from 'node:zlib';
import { unfilter } from './filter';

/** An 8-bit RGBA image, row by row. */
export interface Raster {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

const SIGNATURE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const COLOR_CHANNELS: Readonly<Record<number, number>> = { 0: 1, 2: 3, 4: 2, 6: 4 };

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = (CRC_TABLE[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface Header {
  readonly width: number;
  readonly height: number;
  readonly channels: number;
}

/** The header and the joined image data of the chunks, or undefined for an unsupported format. */
function readChunks(bytes: Uint8Array): { header: Header; idat: Buffer } | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let header: Header = { width: 0, height: 0, channels: 0 };
  const parts: Uint8Array[] = [];
  for (let at = 8; at + 8 <= bytes.length;) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      const channels = COLOR_CHANNELS[body[9] ?? -1] ?? 0;
      if (body[8] !== 8 || body[12] !== 0 || channels === 0) return undefined;
      header = { width: view.getUint32(at + 8), height: view.getUint32(at + 12), channels };
    } else if (type === 'IDAT') parts.push(body);
    at += length + 12;
  }
  return { header, idat: Buffer.concat(parts) };
}

/** Expands gray, gray+alpha, RGB and RGBA pixels to RGBA. */
function toRgba(pixels: Uint8Array, { width, height, channels }: Header): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  // Gray+alpha and RGBA carry alpha as the last channel, the others are opaque.
  const hasAlpha = channels === 2 || channels === 4;
  const colorStep = channels <= 2 ? 0 : 1;
  for (let i = 0; i < width * height; i += 1) {
    const p = i * channels;
    data[i * 4] = pixels[p] ?? 0;
    data[i * 4 + 1] = pixels[p + colorStep] ?? 0;
    data[i * 4 + 2] = pixels[p + colorStep * 2] ?? 0;
    data[i * 4 + 3] = hasAlpha ? (pixels[p + channels - 1] ?? 255) : 255;
  }
  return data;
}

/** Decodes the PNGs that Chromium writes: 8 bits, no interlacing. Returns undefined for others. */
export function decodePng(bytes: Uint8Array): Raster | undefined {
  if (!SIGNATURE.every((b, i) => bytes[i] === b)) return undefined;
  const chunks = readChunks(bytes);
  if (chunks === undefined) return undefined;
  const { header, idat } = chunks;
  const raw = new Uint8Array(inflateSync(idat));
  const pixels = unfilter(raw, header.width, header.height, header.channels);
  return { width: header.width, height: header.height, data: toRgba(pixels, header) };
}

function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(body.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  out.set(Buffer.from(type, 'ascii'), 4);
  out.set(body, 8);
  view.setUint32(body.length + 8, crc32(out.subarray(4, body.length + 8)));
  return out;
}

/** Encodes an RGBA raster as an opaque RGB PNG. The same pixels always give the same bytes. */
export function encodePng({ width, height, data }: Raster): Uint8Array {
  const rows = new Uint8Array(height * (width * 3 + 1));
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const from = (y * width + x) * 4;
      const to = y * (width * 3 + 1) + 1 + x * 3;
      rows[to] = data[from] ?? 0;
      rows[to + 1] = data[from + 1] ?? 0;
      rows[to + 2] = data[from + 2] ?? 0;
    }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 2, 0, 0, 0], 8);
  const parts = [
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 6 })),
    chunk('IEND', new Uint8Array(0)),
  ];
  return Buffer.concat(parts);
}
