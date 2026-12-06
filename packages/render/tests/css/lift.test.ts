import { describe, expect, it } from 'vitest';
import { liftCss } from '../../src/css/tokens';
import { presetCss } from '../../src/css/presets';

describe('liftCss', () => {
  it('adds nothing for the 16:9 stage, so its pixels stay the same', () => {
    expect(liftCss('16:9')).toBe('');
  });

  it('grows the footer and the kicker by the height ratio to the 16:9 stage', () => {
    expect(liftCss('4:3')).toContain('*1.3333');
    expect(liftCss('16:10')).toContain('*1.1111');
  });
});

describe('draw-svg thumbnails', () => {
  it('shows the drawn state in thumbnails and previews, which clone the prepared stage', () => {
    const css = presetCss(new Set(['draw-svg']));
    expect(css).toContain('.pnx-thumb [data-anim="draw-svg"] *');
    expect(css).toContain('.pnx-preview [data-anim="draw-svg"] *');
  });
});
