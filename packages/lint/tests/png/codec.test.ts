import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { decodePng, encodePng } from '../../src/png/codec';
import type { Raster } from '../../src/png/codec';
import { samplePixels } from '../../src/png/sample';
import { composeSheet, scaleTo } from '../../src/png/sheet';

const solid = (width: number, height: number, rgb: readonly [number, number, number]): Raster => {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) data.set([...rgb, 255], i * 4);
  return { width, height, data };
};

describe('png codec', () => {
  it('round-trips any pixels', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 0, max: 2 ** 31 }),
        (width, height, seed) => {
          const data = new Uint8Array(width * height * 4).map(
            (_, i) => ((seed + i * 7919) * 31) % 256,
          );
          for (let i = 3; i < data.length; i += 4) data[i] = 255;
          const back = decodePng(encodePng({ width, height, data }));
          expect(back).toEqual({ width, height, data });
        },
      ),
      { numRuns: 25 },
    );
  });

  it('writes the same bytes for the same pixels', () => {
    const image = solid(8, 8, [10, 20, 30]);
    expect(Buffer.from(encodePng(image)).equals(Buffer.from(encodePng(image)))).toBe(true);
  });

  it('rejects data that is not a PNG', () => {
    expect(decodePng(new Uint8Array([1, 2, 3]))).toBeUndefined();
  });
});

describe('samplePixels', () => {
  it('reads inside the box and clips to the image', () => {
    const image = solid(20, 20, [1, 2, 3]);
    expect(samplePixels(image, { x: 0, y: 0, w: 4, h: 4 }, 2).length).toBeGreaterThan(0);
    expect(samplePixels(image, { x: 15, y: 15, w: 100, h: 100 }).every((p) => p[0] === 1)).toBe(
      true,
    );
    expect(samplePixels(image, { x: 50, y: 50, w: 5, h: 5 })).toEqual([]);
  });
});

describe('contact sheet', () => {
  const shot = (rgb: readonly [number, number, number]) => encodePng(solid(192, 108, rgb));

  it('scales with a box filter', () => {
    const half = scaleTo(solid(10, 10, [200, 100, 50]), 5);
    expect([half.width, half.height]).toEqual([5, 5]);
    expect([...half.data.subarray(0, 4)]).toEqual([200, 100, 50, 255]);
  });

  it('puts thumbnails in a grid and is reproducible', () => {
    const shots = [shot([255, 0, 0]), shot([0, 255, 0]), shot([0, 0, 255])];
    const sheet = composeSheet(shots, { columns: 2, cellWidth: 96, gap: 4 });
    const decoded = decodePng(sheet);
    expect([decoded?.width, decoded?.height]).toEqual([2 * 96 + 3 * 4, 2 * 54 + 3 * 4]);
    expect([...(decoded?.data.subarray((4 * 204 + 4) * 4, (4 * 204 + 4) * 4 + 3) ?? [])]).toEqual([
      255, 0, 0,
    ]);
    expect(
      Buffer.from(composeSheet(shots, { columns: 2, cellWidth: 96, gap: 4 })).equals(
        Buffer.from(sheet),
      ),
    ).toBe(true);
  });

  it('skips unreadable images and handles an empty list', () => {
    expect(decodePng(composeSheet([new Uint8Array([1])]))).toBeDefined();
    expect(decodePng(composeSheet([]))).toBeDefined();
  });
});
