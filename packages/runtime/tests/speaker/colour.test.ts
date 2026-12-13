import { describe, expect, it } from 'vitest';
import {
  channelGradient,
  channelText,
  hexToOklch,
  cssToOklch,
  oklchCss,
  oklchToRgb,
  pushRecent,
  toHex,
} from '../../src/speaker/logic/colour';

describe('OKLCH colour maths', () => {
  it('round-trips hex through OKLCH', () => {
    for (const hex of ['#ff4d4f', '#ffc53d', '#4d8bff', '#ffffff', '#111111', '#8b8f9a']) {
      const c = hexToOklch(hex);
      expect(c).not.toBeNull();
      expect(toHex(c!)).toBe(hex);
    }
  });

  it('rejects text that is not a six digit hex', () => {
    expect(hexToOklch('#fff')).toBeNull();
    expect(hexToOklch('red')).toBeNull();
    expect(hexToOklch(' ABCDEF ')).not.toBeNull();
  });

  it('flags colours outside sRGB and clips them', () => {
    const out = oklchToRgb({ l: 0.7, c: 0.4, h: 150 });
    expect(out.inGamut).toBe(false);
    for (const v of out.rgb) expect(v).toBeGreaterThanOrEqual(0);
    expect(oklchToRgb({ l: 0.5, c: 0, h: 0 }).inGamut).toBe(true);
  });

  it('writes CSS and slider text', () => {
    const c = { l: 0.7, c: 0.17, h: 275 };
    expect(oklchCss(c)).toBe('oklch(70.0% 0.170 275.0)');
    expect(channelText(c, 'l')).toBe('70');
    expect(channelText(c, 'c')).toBe('0.170');
    expect(channelText(c, 'h')).toBe('275');
    expect(channelGradient(c, 'h').startsWith('linear-gradient(90deg,')).toBe(true);
  });

  it('keeps recent colours unique and short', () => {
    const a = hexToOklch('#ff0000')!;
    const b = hexToOklch('#00ff00')!;
    const list = pushRecent(pushRecent(pushRecent([], a, 6), b, 6), a, 6);
    expect(list.map(toHex)).toEqual(['#ff0000', '#00ff00']);
    let many: ReturnType<typeof pushRecent> = [];
    for (let i = 0; i < 10; i++) many = pushRecent(many, { l: 0.5, c: 0.1, h: i * 30 }, 6);
    expect(many).toHaveLength(6);
  });

  it('reads hex and oklch text as a colour', () => {
    expect(cssToOklch('#ff0000')).toEqual(hexToOklch('#ff0000'));
    expect(cssToOklch('oklch(0.6 0.26 345)')).toEqual({ l: 0.6, c: 0.26, h: 345 });
    expect(cssToOklch('oklch(60% 0.26 345deg / 0.5)')).toEqual({ l: 0.6, c: 0.26, h: 345 });
    expect(cssToOklch('var(--x)')).toBeNull();
  });
});
