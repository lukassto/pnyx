import { describe, expect, it } from 'vitest';
import { brandHead } from '../../src/output/brand-head';

describe('brandHead', () => {
  it('writes nothing without colours', () => {
    expect(brandHead(undefined)).toEqual([]);
  });

  it('writes nothing when a colour has characters that could leave an attribute', () => {
    for (const bg of ["#fff' onload='x", '#fff"><script>', 'red;}</style>'])
      expect(brandHead({ bg, ink: '#000' }), bg).toEqual([]);
    expect(brandHead({ bg: '#fff', ink: "x'y" })).toEqual([]);
  });

  it('encodes what would end a URL or a tag and accepts functional colours', () => {
    const [icon, theme] = brandHead({ bg: 'oklch(20% 0.02 250)', ink: '#fafafa' });
    expect(icon).toContain('%25');
    expect(icon).toContain('%23fafafa');
    expect(icon?.slice(icon.indexOf('href="') + 6, -2)).not.toMatch(/[<>#"]/);
    expect(theme).toBe('<meta name="theme-color" content="oklch(20% 0.02 250)">');
  });
});
