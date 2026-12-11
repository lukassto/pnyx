import { describe, expect, it } from 'vitest';
import { gridCycle, gridJump, gridKey, gridLayout, gridMove } from '../../src/logic/grid';

const ASPECT = 16 / 9;
const CAPTION = 28;

describe('gridLayout', () => {
  it.each([
    [1920, 1080],
    [1366, 768],
    [1100, 700],
    [800, 600],
  ])('shows several columns of 40 slides at %ix%i and keeps them inside the width', (w, h) => {
    const g = gridLayout(40, w, h, ASPECT, CAPTION);
    expect(g.cols).toBeGreaterThan(1);
    expect(g.cellW).toBeGreaterThanOrEqual(120);
    expect(g.cols * g.cellW + (g.cols - 1) * 16 + 96).toBeLessThanOrEqual(w);
    expect(g.rows).toBe(Math.ceil(40 / g.cols));
    expect(g.pageRows).toBeGreaterThanOrEqual(1);
  });

  it('fits the whole grid in a large window without scrolling', () => {
    const g = gridLayout(40, 1920, 1080, ASPECT, CAPTION);
    const used = g.rows * (g.cellH + CAPTION) + (g.rows - 1) * 16 + 96;
    expect(used).toBeLessThanOrEqual(1080);
  });

  it('fits the width and scrolls when nothing fits the window', () => {
    const g = gridLayout(40, 800, 600, ASPECT, CAPTION);
    expect(g.rows * (g.cellH + CAPTION)).toBeGreaterThan(600);
    expect(g.cols).toBe(4);
  });

  it('keeps the old result for a small deck and survives an empty or tiny case', () => {
    expect(gridLayout(3, 1280, 720, ASPECT, CAPTION).cols).toBeLessThanOrEqual(3);
    expect(gridLayout(0, 100, 100, ASPECT).cols).toBe(1);
    expect(gridLayout(5, 100, 100, ASPECT).cellW).toBeGreaterThan(0);
  });
});

describe('gridMove and gridJump', () => {
  it('moves by one cell and clamps', () => {
    expect(gridMove(0, 'left', 4, 10)).toBe(0);
    expect(gridMove(8, 'down', 4, 10)).toBe(9);
    expect(gridMove(5, 'up', 4, 10)).toBe(1);
  });
  it('jumps to the first and last slide', () => {
    expect(gridJump(7, 'Home', 4, 40, 3)).toBe(0);
    expect(gridJump(7, 'End', 4, 40, 3)).toBe(39);
  });
  it('moves by a page of rows, keeps the column and clamps', () => {
    expect(gridJump(5, 'PageDown', 4, 40, 3)).toBe(17);
    expect(gridJump(17, 'PageUp', 4, 40, 3)).toBe(5);
    expect(gridJump(2, 'PageUp', 4, 40, 3)).toBe(0);
    expect(gridJump(35, 'PageDown', 4, 40, 3)).toBe(39);
    expect(gridJump(0, 'PageDown', 4, 40, 0)).toBe(4);
  });
  it('cycles with Tab and wraps at both ends', () => {
    expect(gridCycle(0, false, 3)).toBe(1);
    expect(gridCycle(2, false, 3)).toBe(0);
    expect(gridCycle(0, true, 3)).toBe(2);
  });
});

describe('gridKey', () => {
  const grid = { cols: 4, pageRows: 3, count: 40 };
  it('maps navigation keys and ignores the others', () => {
    expect(gridKey(5, 'ArrowRight', grid)).toBe(6);
    expect(gridKey(5, 'PageDown', grid)).toBe(17);
    expect(gridKey(5, 'End', grid)).toBe(39);
    expect(gridKey(5, 'Enter', grid)).toBeNull();
    expect(gridKey(5, 'toString', grid)).toBeNull();
  });
});
