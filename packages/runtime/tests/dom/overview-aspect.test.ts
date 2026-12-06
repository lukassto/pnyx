// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createOverview } from '../../src/dom/overview';
import type { TbData } from '../../src/types';
import { makeEnv } from '../helpers/page';

const ASPECTS = [
  { w: 1440, h: 1080 },
  { w: 1728, h: 1080 },
  { w: 1920, h: 1080 },
];

describe('overview thumbnails', () => {
  it.each(ASPECTS)('size the thumbnail stages to the deck aspect $w:$h', (aspect) => {
    const env = makeEnv('<p></p>');
    const data = {
      aspect,
      slides: [{ title: 'One' }, { title: 'Two' }],
    } as unknown as TbData;
    const nodes = [document.createElement('section'), document.createElement('section')];
    const overview = createOverview(
      env,
      data,
      nodes,
      (k) => k,
      () => undefined,
    );
    overview.open(0);
    // The thumbnail stages inherit the size from the grid, as no style on them overrides it.
    expect(overview.el.style.getPropertyValue('--pnx-w')).toBe(String(aspect.w));
    expect(overview.el.style.getPropertyValue('--pnx-h')).toBe(String(aspect.h));
    expect(overview.el.querySelectorAll('.pnx-thumb-stage')).toHaveLength(2);
  });
});
