import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { decodePng, encodePng } from '../../src/png/codec';

const WIDTH = 5;
const HEIGHT = 5;
const BPP = 4;

const paeth = (a: number, b: number, c: number): number => {
  const p = a + b - c;
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/** Forward PNG filter of one row, the inverse of what the decoder does. */
function filterRow(type: number, row: Uint8Array, above: Uint8Array): number[] {
  return Array.from(row, (value, i) => {
    const left = i >= BPP ? (row[i - BPP] ?? 0) : 0;
    const up = above[i] ?? 0;
    const upLeft = i >= BPP ? (above[i - BPP] ?? 0) : 0;
    const predictor = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][type] ?? 0;
    return (value - predictor) & 0xff;
  });
}

/** Wraps an IDAT payload into a PNG with a valid structure (the decoder does not check CRCs). */
function pngWith(rows: number[], colorType = 6): Uint8Array {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, WIDTH);
  view.setUint32(4, HEIGHT);
  header.set([8, colorType, 0, 0, 0], 8);
  const chunk = (type: string, body: Uint8Array): Uint8Array => {
    const out = new Uint8Array(body.length + 12);
    new DataView(out.buffer).setUint32(0, body.length);
    out.set(Buffer.from(type, 'ascii'), 4);
    out.set(body, 8);
    return out;
  };
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Uint8Array.from(rows))),
    chunk('IEND', new Uint8Array(0)),
  ]);
}

describe('png decoding', () => {
  it('reverses every row filter', () => {
    const pixels = Uint8Array.from(
      { length: WIDTH * HEIGHT * BPP },
      (_, i) => (i * 37 + (i >> 3) * 11) % 256,
    );
    const rows: number[] = [];
    for (let y = 0; y < HEIGHT; y += 1) {
      const row = pixels.subarray(y * WIDTH * BPP, (y + 1) * WIDTH * BPP);
      const above =
        y === 0
          ? new Uint8Array(WIDTH * BPP)
          : pixels.subarray((y - 1) * WIDTH * BPP, y * WIDTH * BPP);
      rows.push(y, ...filterRow(y, row, above));
    }
    expect(decodePng(pngWith(rows))?.data).toEqual(pixels);
  });

  it('reads grey and RGB images and refuses what it cannot read', () => {
    const grey = decodePng(
      pngWith(Array.from({ length: HEIGHT }, () => [0, 10, 20, 30, 40, 50]).flat(), 0),
    );
    expect([...(grey?.data.subarray(0, 8) ?? [])]).toEqual([10, 10, 10, 255, 20, 20, 20, 255]);
    expect(decodePng(pngWith([], 3))).toBeUndefined();
    expect(decodePng(encodePng({ width: 1, height: 1, data: new Uint8Array(4) }))).toBeDefined();
  });

  it('reads grey with alpha and keeps the alpha channel', () => {
    const rows = Array.from({ length: HEIGHT }, () => [
      0, 10, 128, 20, 255, 30, 0, 40, 7, 50, 200,
    ]).flat();
    const grey = decodePng(pngWith(rows, 4));
    expect([...(grey?.data.subarray(0, 12) ?? [])]).toEqual([
      10, 10, 10, 128, 20, 20, 20, 255, 30, 30, 30, 0,
    ]);
  });

  it('reads RGB without alpha as opaque', () => {
    const row = [0, ...Array.from({ length: WIDTH }, (_, i) => [i, i + 1, i + 2]).flat()];
    const rgb = decodePng(pngWith(Array.from({ length: HEIGHT }, () => row).flat(), 2));
    expect([...(rgb?.data.subarray(4, 8) ?? [])]).toEqual([1, 2, 3, 255]);
  });

  it('refuses other bit depths and interlaced images', () => {
    const png = pngWith([], 6);
    const deep = Uint8Array.from(png);
    deep[24] = 16;
    expect(decodePng(deep)).toBeUndefined();
    const interlaced = Uint8Array.from(png);
    interlaced[28] = 1;
    expect(decodePng(interlaced)).toBeUndefined();
  });
});
