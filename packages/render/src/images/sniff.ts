// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** What the file header says about an image. */
export interface ImageInfo {
  readonly mime: string;
  readonly width?: number;
  readonly height?: number;
}

const startsWith = (bytes: Uint8Array, ...sig: number[]): boolean =>
  sig.every((value, index) => bytes[index] === value);
const u16 = (b: Uint8Array, i: number): number => ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
const u32 = (b: Uint8Array, i: number): number => u16(b, i) * 65536 + u16(b, i + 2);
const le16 = (b: Uint8Array, i: number): number => (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8);
const le24 = (b: Uint8Array, i: number): number => le16(b, i) | ((b[i + 2] ?? 0) << 16);
const ascii = (b: Uint8Array, from: number, to: number): string =>
  String.fromCharCode(...b.subarray(from, to));

function jpeg(bytes: Uint8Array): ImageInfo {
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) return { mime: 'image/jpeg' };
    const marker = bytes[i + 1] ?? 0;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { mime: 'image/jpeg', height: u16(bytes, i + 5), width: u16(bytes, i + 7) };
    i += 2 + u16(bytes, i + 2);
  }
  return { mime: 'image/jpeg' };
}

function webp(bytes: Uint8Array): ImageInfo {
  const kind = ascii(bytes, 12, 16);
  if (kind === 'VP8X')
    return { mime: 'image/webp', width: le24(bytes, 24) + 1, height: le24(bytes, 27) + 1 };
  if (kind === 'VP8 ')
    return {
      mime: 'image/webp',
      width: le16(bytes, 26) & 0x3fff,
      height: le16(bytes, 28) & 0x3fff,
    };
  if (kind === 'VP8L') {
    const bits = le16(bytes, 21) | (le16(bytes, 23) << 16);
    return { mime: 'image/webp', width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  return { mime: 'image/webp' };
}

/** Recognises the supported image formats by their first bytes and reads the pixel size. */
export function sniffImage(bytes: Uint8Array): ImageInfo | undefined {
  if (startsWith(bytes, 0x89, 0x50, 0x4e, 0x47) && bytes.length > 24)
    return { mime: 'image/png', width: u32(bytes, 16), height: u32(bytes, 20) };
  if (startsWith(bytes, 0xff, 0xd8)) return jpeg(bytes);
  if (startsWith(bytes, 0x47, 0x49, 0x46, 0x38) && bytes.length > 10)
    return { mime: 'image/gif', width: le16(bytes, 6), height: le16(bytes, 8) };
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return webp(bytes);
  const head = ascii(bytes, 0, Math.min(bytes.length, 256)).trimStart();
  if (/^(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)?<svg[\s>]/i.test(head))
    return { mime: 'image/svg+xml' };
  return undefined;
}
