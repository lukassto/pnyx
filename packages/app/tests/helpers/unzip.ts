import { crc32, inflateRawSync } from 'node:zlib';

export interface UnzippedEntry {
  readonly path: string;
  readonly data: Uint8Array;
  readonly method: number;
}

/** A small zip reader for tests: reads the central directory and checks every CRC. */
export function unzip(zip: Uint8Array): UnzippedEntry[] {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let end = zip.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('no end of central directory');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out: UnzippedEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('bad central header');
    const method = view.getUint16(at + 10, true);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extra = view.getUint16(at + 30, true);
    const comment = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const path = new TextDecoder().decode(zip.subarray(at + 46, at + 46 + nameLength));
    const dataAt = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const body = zip.subarray(dataAt, dataAt + size);
    const data = method === 8 ? new Uint8Array(inflateRawSync(body)) : body;
    if (crc32(data) !== crc) throw new Error(`bad crc for ${path}`);
    out.push({ path, data, method });
    at += 46 + nameLength + extra + comment;
  }
  return out;
}

export const textOf = (entries: readonly UnzippedEntry[], path: string): string => {
  const hit = entries.find((e) => e.path === path);
  if (hit === undefined) throw new Error(`missing ${path}`);
  return new TextDecoder().decode(hit.data);
};
