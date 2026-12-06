import { describe, expect, it } from 'vitest';
import {
  assetBlocked,
  assetMissing,
  imageDistortion,
  imageResolution,
} from '../../src/rules/images';
import { deck, image } from '../fixtures/measure';

const one = (...images: ReturnType<typeof image>[]) => deck([{ images }]);

describe('image rules', () => {
  it('flags an image with fewer pixels than its width', () => {
    expect(imageResolution.check(one(image({ natW: 800, w: 1200 })))[0]).toMatchObject({
      measured: 800,
      limit: 1200,
    });
  });
  it('tolerates a small upscale and skips broken images', () => {
    expect(
      imageResolution.check(
        one(image({ natW: 1600, w: 1728 }), image({ natW: 0, complete: false })),
      ),
    ).toEqual([]);
  });
  it('flags a stretched image but not a cropped one', () => {
    expect(
      imageDistortion.check(
        one(image({ fit: 'fill', natW: 1000, natH: 1000, w: 1000, h: 500 })),
      )[0],
    ).toMatchObject({ measured: 50 });
    expect(
      imageDistortion.check(one(image({ fit: 'cover', natW: 1000, natH: 1000, w: 1000, h: 500 }))),
    ).toEqual([]);
    expect(
      imageDistortion.check(one(image({ fit: 'fill', natW: 1920, natH: 1080, w: 960, h: 540 }))),
    ).toEqual([]);
  });
  it('flags images that did not load', () => {
    expect(
      assetMissing.check(one(image({ complete: false, src: 'images/x.png' })))[0],
    ).toMatchObject({ selector: 'images/x.png' });
    expect(assetMissing.check(one(image()))).toEqual([]);
  });
  it('flags blocked requests', () => {
    expect(assetBlocked.check(deck([{}], { failed: ['https://example.com/a.js'] }))).toHaveLength(
      1,
    );
    expect(assetBlocked.check(deck([{}]))).toEqual([]);
  });
});
