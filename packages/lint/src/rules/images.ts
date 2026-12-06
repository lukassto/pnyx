// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { THRESHOLDS } from '../config/thresholds';
import type { Rule } from '../types';
import { finding, perSlide } from './finding';
import { round } from './geometry';

export const imageResolution: Rule = {
  id: 'image-resolution',
  code: 'E_LINT_IMAGE_LOW_RES',
  severity: 'warning',
  tags: ['browser'],
  summary: 'An image has fewer pixels than the space it fills.',
  rationale:
    'The stage is shown at 1920 px or more, so an image with fewer pixels than its width looks soft.',
  fix: 'Use an image that is at least as wide as it is shown.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.images
        .filter((i) => i.complete && i.natW < i.w * THRESHOLDS.image.minScale - 0.5)
        .map((i) => finding(slide, i.sel, { measured: i.natW, limit: Math.round(i.w) })),
    ),
};

export const imageDistortion: Rule = {
  id: 'image-distortion',
  code: 'E_LINT_IMAGE_DISTORTED',
  severity: 'warning',
  tags: ['browser'],
  summary: 'An image is stretched.',
  rationale: 'Stretched images look wrong. Cropping with object-fit keeps the proportions.',
  fix: 'Use an image with the aspect ratio of its frame or crop it with the image options.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.images.flatMap((i) => {
        if (!i.complete || i.natH === 0 || i.h === 0 || !['fill', ''].includes(i.fit)) return [];
        const stretch = Math.abs(i.natW / i.natH / (i.w / i.h) - 1);
        return stretch > THRESHOLDS.image.maxStretch
          ? [finding(slide, i.sel, { measured: round(stretch * 100) })]
          : [];
      }),
    ),
};

export const assetMissing: Rule = {
  id: 'asset-missing',
  code: 'E_LINT_ASSET_MISSING',
  severity: 'error',
  tags: ['browser'],
  summary: 'An image did not load.',
  rationale: 'A broken image shows as an empty frame in front of the audience.',
  fix: 'Check the path, copy the file into the deck folder and render again.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.images.filter((i) => !i.complete).map((i) => finding(slide, i.src || i.sel)),
    ),
};

export const assetBlocked: Rule = {
  id: 'asset-blocked',
  code: 'E_LINT_ASSET_BLOCKED',
  severity: 'error',
  tags: ['browser'],
  summary: 'The page tried to load something the policy blocks.',
  rationale:
    'The Content-Security-Policy allows files of the deck folder only. A blocked request is a resource that will be missing.',
  fix: 'Use files from the deck folder only.',
  check: (m) => m.failed.map((url) => finding(undefined, url)),
};
