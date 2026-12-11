// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import type { Theme } from '@pnyx/core';
import { APP_DEFAULTS } from '../../config/defaults';
import type { FsPort } from '../../ports';
import { chooseImages, declsOfClasses, loadCandidate, sideOf } from './assets';
import type { OutFile } from './assets';
import { gradientSvg } from './gradient-svg';
import { glowGradients } from './glow';
import type { Glow } from './glow';
import { IMPORT_LIMITS as L } from './limits';
import { ROOT, STAGE } from './look-colors';
import type { Backgrounds } from './look-colors';
import { pick } from './sheet';
import type { Sheet } from './sheet';
import type { Source } from './source';
import type { Reporter } from './report';

type Layer = NonNullable<Theme['layers']>[number];
type Brand = NonNullable<Theme['brand']>;

/** Layers and the logo of the theme, with the files they need. */
export interface LayerPlan {
  readonly layers: Layer[];
  readonly brand: Brand | undefined;
  readonly files: OutFile[];
}

// Just under the strength that the lint calls strong, so an imported gradient does not warn.
const GRADIENT_OPACITY = Math.round((DEFAULTS.design.strongOpacity - 0.01) * 100) / 100;

const BG_POSITION = ['background-position', 'background-size', 'background'] as const;

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

/** Gradients become generated SVG layers: the page's own colours and numbers, nothing copied. */
function gradientLayers(
  bg: Backgrounds,
  glows: readonly Glow[],
  report: Reporter,
): { layers: Layer[]; files: OutFile[] } {
  const layers: Layer[] = [];
  const files: OutFile[] = [];
  const all = [
    ...bg.gradients.map((g) => ({ ...g, glow: false })),
    ...glows.map((g) => ({ ...g, glow: true })),
  ];
  for (const [index, found] of all.slice(0, L.maxGradientLayers).entries()) {
    const path = `${APP_DEFAULTS.files.assetsDir}/gradient-${index + 1}.svg`;
    files.push({ path, bytes: encode(gradientSvg(found.value)) });
    // A full layer gets a scrim unless it names its own. The gradient is the background itself.
    layers.push({ image: path, position: 'full', opacity: GRADIENT_OPACITY, scrim: 0 });
    const linear = found.value.kind === 'linear';
    const key = found.glow ? 'layerGlow' : linear ? 'layerGradient' : 'layerGradientApprox';
    report.add(linear && !found.glow ? 'taken' : 'approximated', 'layers', key, {
      from: found.from,
      path,
      kind: found.value.kind,
    });
  }
  if (all.length > L.maxGradientLayers)
    report.add('unmapped', 'layers', 'layerGradientSkipped', { max: L.maxGradientLayers });
  return { layers, files };
}

/** Plans the layers: gradients first, then one picture, and the logo as the brand mark. */
export async function planLayers(
  fs: Pick<FsPort, 'readBytes'>,
  sheet: Sheet,
  source: Source,
  bg: Backgrounds,
  report: Reporter,
): Promise<LayerPlan> {
  const { layers, files } = gradientLayers(bg, glowGradients(sheet), report);
  const url = bg.urls[0];
  const chosen = chooseImages(
    source.scan.images,
    source.base,
    url === undefined ? undefined : { ref: url.value, base: source.base },
  );
  let brand: Brand | undefined;
  if (chosen.logo !== undefined) {
    const loaded = await loadCandidate(fs, chosen.logo, 'logo', report, 'brand.logo');
    if (loaded !== undefined) {
      const side = sideOf(declsOfClasses(sheet, chosen.logo.classes));
      brand = { logo: loaded.copied.path, logoPosition: `${side.v}-${side.h}` };
      files.push(loaded.file);
      report.add('taken', 'brand.logo', 'logoImage', {
        src: chosen.logo.ref,
        path: loaded.copied.path,
      });
    }
  }
  const room = layers.length < 3;
  if (chosen.picture !== undefined && room) {
    const picture = chosen.picture;
    const loaded = await loadCandidate(fs, picture, 'picture', report, 'layers');
    if (loaded !== undefined) {
      const decls =
        picture.classes.length > 0
          ? declsOfClasses(sheet, picture.classes)
          : [STAGE, ROOT].flatMap((test) =>
              pick(sheet, test, BG_POSITION).map((p) => ({ prop: BG_POSITION[0], value: p.value })),
            );
      const side = sideOf(decls);
      layers.push({
        image: loaded.copied.path,
        position: side.cover ? 'full' : `${side.v}-${side.h}`,
        size: L.pictureSize,
        opacity: L.pictureOpacity,
      });
      files.push(loaded.file);
      report.add('approximated', 'layers', 'layerImage', {
        src: picture.ref,
        path: loaded.copied.path,
      });
    }
  }
  return { layers, brand, files };
}
