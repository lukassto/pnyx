import { describe, expect, it } from 'vitest';
import { reedSolomon } from '../../src/qr/galois';
import { byteCapacity, BLOCKS, MAX_VERSION, dataCodewords } from '../../src/qr/tables';
import { qrBytes, qrMatrix, qrSvg } from '../../src/qr/index';

// Total codewords (data plus error correction) of versions 1 to 10, from the QR standard.
const RAW = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];

describe('qr tables', () => {
  it('add up to the codeword totals of the standard', () => {
    for (const level of ['L', 'M'] as const)
      RAW.forEach((raw, index) => {
        const spec = BLOCKS[level][index];
        const blocks = spec?.groups.reduce((sum, [count]) => sum + count, 0) ?? 0;
        expect(dataCodewords(index + 1, level) + blocks * (spec?.ec ?? 0)).toBe(raw);
      });
  });

  it('give 271 bytes for the largest supported code', () => {
    expect(byteCapacity(MAX_VERSION, 'L')).toBe(271);
  });
});

describe('reed-solomon', () => {
  it('matches the textbook example for HELLO WORLD in version 1-M', () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    expect(reedSolomon(data, 10)).toEqual([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  });
});

describe('qr matrix', () => {
  const grid = qrMatrix('https://github.com/lukassto/pnyx') ?? [];

  it('has the size of its version and the finder patterns', () => {
    expect(grid.length).toBe(29);
    for (const [x, y] of [
      [0, 0],
      [22, 0],
      [0, 22],
    ] as const) {
      expect(grid[y]?.[x]).toBe(true);
      expect(grid[y + 3]?.[x + 3]).toBe(true);
      expect(grid[y + 1]?.[x + 1]).toBe(false);
    }
  });

  it('matches the committed code that ZXing decodes', async () => {
    const ascii = grid.map((row) => row.map((d) => (d ? '#' : '.')).join('')).join('\n');
    await expect(`${ascii}\n`).toMatchFileSnapshot('../__golden__/qr-github.txt');
  });

  it('is deterministic', () => {
    expect(qrMatrix('same')).toEqual(qrMatrix('same'));
  });

  it('encodes UTF-8 and counts bytes, not characters', () => {
    expect(qrBytes('Привет')).toBe(12);
    expect(qrMatrix('Привет')).toBeDefined();
  });

  it('accepts 271 bytes and refuses 272', () => {
    expect(qrMatrix('a'.repeat(271))).toBeDefined();
    expect(qrMatrix('a'.repeat(272))).toBeUndefined();
    expect(qrSvg('a'.repeat(272), 'x')).toBeUndefined();
  });

  it('draws svg with a quiet zone and an escaped label', () => {
    const svg = qrSvg('x', '<b>"');
    expect(svg).toContain('viewBox="0 0 29 29"');
    expect(svg).toContain('&lt;b&gt;&quot;');
    expect(svg).not.toContain('<b>');
  });
});
