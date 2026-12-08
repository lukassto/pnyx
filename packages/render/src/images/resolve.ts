// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, isLocalRef, slideFiles, warningIssue } from '@pnyx/core';
import type { Deck, Issue } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import type { ImageRef } from '../layouts/context';
import { toBase64 } from '../theme/fonts';
import type { AssetMap } from '../types';
import { sniffImage } from './sniff';

const I = RENDER_DEFAULTS.images;

/** The prepared images of a render: lookup, usage and problems. */
export interface ImageSet {
  readonly resolve: (src: string) => ImageRef | undefined;
  /** Every referenced path, for the unused-asset check. */
  readonly used: ReadonlySet<string>;
  readonly issues: readonly Issue[];
}

/** All local image references of a deck: image slides, card images, video posters and the brand logo. */
export function referencedImages(deck: Deck, extra: readonly (string | undefined)[]): string[] {
  const paths = new Set<string>();
  for (const slide of deck.slides) for (const src of slideFiles(slide).images) paths.add(src);
  for (const path of [deck.meta.brand?.logo, ...extra]) if (path !== undefined) paths.add(path);
  return [...paths];
}

/**
 * Checks every image against the assets and prepares the URL to use. In single-file mode the URL is
 * a data URI, otherwise the deck-relative path that the CLI copies next to the page.
 */
export function prepareImages(
  paths: readonly string[],
  assets: AssetMap,
  inlineData: boolean,
): ImageSet {
  const refs = new Map<string, ImageRef>();
  const issues: Issue[] = [];
  paths.forEach((src, index) => {
    const checked = checkImage(src, assets[src], inlineData, { path: `images[${index}].src` });
    issues.push(...checked.issues);
    if (checked.ref !== undefined) refs.set(src, checked.ref);
  });
  return { resolve: (src) => refs.get(src), used: new Set(paths), issues };
}

/** Validates one image file. It yields a reference when the file is usable, and issues otherwise. */
function checkImage(
  src: string,
  bytes: Uint8Array | undefined,
  inlineData: boolean,
  where: { path: string },
): { ref?: ImageRef; issues: Issue[] } {
  if (bytes === undefined || !isLocalRef(src))
    return { issues: [errorIssue('E_RENDER_IMAGE_MISSING', { src }, where)] };
  const info = sniffImage(bytes);
  if (
    info === undefined ||
    !I.mimeTypes.includes(info.mime as never) ||
    bytes.length > I.maxBytes
  ) {
    const detail = info === undefined ? 'unknown format' : `${bytes.length} bytes`;
    return {
      issues: [
        errorIssue('E_RENDER_IMAGE_INVALID', { src, detail, max: I.maxBytes / 1048576 }, where),
      ],
    };
  }
  const small = info.width !== undefined && info.width < I.minWidth;
  return {
    issues: small
      ? [warningIssue('E_RENDER_IMAGE_SMALL', { src, width: info.width, min: I.minWidth }, where)]
      : [],
    ref: {
      url: inlineData ? `data:${info.mime};base64,${toBase64(bytes)}` : encodeURI(src),
      ...(info.width === undefined ? {} : { width: info.width }),
      ...(info.height === undefined ? {} : { height: info.height }),
    },
  };
}

/** Assets that nothing references, as warnings. Font files of the theme count as referenced. */
export function unusedAssets(
  assets: AssetMap,
  used: ReadonlySet<string>,
  keep: ReadonlySet<string>,
): Issue[] {
  return Object.keys(assets)
    .filter((src) => !used.has(src) && !keep.has(src))
    .sort()
    .map((src) =>
      warningIssue(
        /\.(?:mp4|webm)$/i.test(src) ? 'E_RENDER_VIDEO_UNUSED' : 'E_RENDER_IMAGE_UNUSED',
        {
          src,
        },
      ),
    );
}
