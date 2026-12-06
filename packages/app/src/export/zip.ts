// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { crc32, deflateRawSync } from 'node:zlib';

export interface ZipEntry {
  /** Path inside the archive with `/` as separator. */
  readonly path: string;
  readonly data: Uint8Array | string;
}

const SIG = { local: 0x04034b50, central: 0x02014b50, end: 0x06054b50 };
const VERSION = 20;
const UTF8_FLAG = 0x0800;
const METHOD = { store: 0, deflate: 8 };
/** The DOS date cannot show a year before 1980. */
const DOS_EPOCH = 1980;
/** Formats that are already compressed gain nothing from deflate. */
const PACKED = /\.(png|jpe?g|webp|woff2|zip|gif|avif)$/i;

const encoder = new TextEncoder();

function dosStamp(ms: number): { time: number; date: number } {
  const d = new Date(ms);
  const year = Math.max(DOS_EPOCH, d.getUTCFullYear());
  return {
    time: (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1),
    date: ((year - DOS_EPOCH) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate(),
  };
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/**
 * A zip archive in memory. A small writer of its own because the formats here need nothing more:
 * flat entries, UTF-8 names, deflate or store. `modified` is passed in so the output is stable.
 */
export function createZip(entries: readonly ZipEntry[], modified: number): Uint8Array {
  const stamp = dosStamp(modified);
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.path.replaceAll('\\', '/'));
    const raw = typeof entry.data === 'string' ? encoder.encode(entry.data) : entry.data;
    const packed = PACKED.test(entry.path) ? undefined : deflateRawSync(raw);
    const stored = packed === undefined || packed.length >= raw.length;
    const body = stored ? raw : packed;
    const method = stored ? METHOD.store : METHOD.deflate;
    const crc = crc32(raw);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, SIG.local, true);
    local.setUint16(4, VERSION, true);
    local.setUint16(6, UTF8_FLAG, true);
    local.setUint16(8, method, true);
    local.setUint16(10, stamp.time, true);
    local.setUint16(12, stamp.date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, SIG.central, true);
    central.setUint16(4, VERSION, true);
    central.setUint16(6, VERSION, true);
    central.setUint16(8, UTF8_FLAG, true);
    central.setUint16(10, method, true);
    central.setUint16(12, stamp.time, true);
    central.setUint16(14, stamp.date, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, body.length, true);
    central.setUint32(24, raw.length, true);
    central.setUint16(28, name.length, true);
    central.setUint32(42, offset, true);
    const head = new Uint8Array(local.buffer);
    locals.push(head, name, body);
    centrals.push(new Uint8Array(central.buffer), name);
    offset += head.length + name.length + body.length;
  }
  const directory = concat(centrals);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, SIG.end, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, directory.length, true);
  end.setUint32(16, offset, true);
  return concat([...locals, directory, new Uint8Array(end.buffer)]);
}
