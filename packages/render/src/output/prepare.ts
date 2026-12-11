// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { resolveLook, trustOf, warningIssue } from '@pnyx/core';
import type { Deck, Issue, Look, TrustLevel } from '@pnyx/core';
import { assembleExtensions } from '../extend/assemble';
import type { Assembled } from '../extend/assemble';
import { backgroundVideos, extensionImages, resolveVideo } from '../extend/assets';
import { strongLayerIssues, unsafeLayerIssues } from '../extend/layers';
import { prepareImages, referencedImages } from '../images/resolve';
import type { ImageSet } from '../images/resolve';
import type { RenderInput } from '../types';
import { prepareVideos } from '../video/resolve';
import type { VideoSet } from '../video/resolve';

/** The result of `prepare`. */
export interface Prepared {
  readonly level: TrustLevel;
  readonly looks: readonly Look[];
  readonly ext: Assembled;
  readonly images: ImageSet;
  /** The video files of video slides. */
  readonly videos: VideoSet;
  readonly videoUrl: (src: string) => string | undefined;
  readonly issues: readonly Issue[];
}

/** One warning per background video that cannot be used. */
function videoIssues(videos: ReadonlyMap<string, ReturnType<typeof resolveVideo>>): Issue[] {
  return [...videos].flatMap(([src, found]) =>
    'reason' in found
      ? [
          warningIssue(
            'E_RENDER_IMAGE_INVALID',
            { src, detail: found.reason, max: 16 },
            { path: 'background' },
          ),
        ]
      : [],
  );
}

/** Everything the slides need before they render: trust level, looks, extension files, media. */
export function prepare(input: RenderInput, single: boolean): Prepared {
  const { deck, theme } = input;
  const level = trustOf(deck);
  const looks = resolveLook(deck.slides);
  const ext = assembleExtensions(level, input.project, input.pack);
  const assets = { ...(input.pack?.assets ?? {}), ...(input.assets ?? {}) };
  const sources = [...(input.pack?.layouts ?? []), ...(input.project?.layouts ?? [])];
  const themeLayers = (theme.theme.layers ?? []).map((layer) => layer.image);
  const paths = new Set([
    ...referencedImages(deck, [theme.theme.brand?.logo, ...themeLayers]),
    ...extensionImages(deck, looks, sources),
  ]);
  const slideLayers = deck.slides.flatMap((slide) =>
    Array.isArray(slide.layers) ? slide.layers.map((layer) => layer.image) : [],
  );
  const images = prepareImages([...paths], assets, single);
  const slideVideos = prepareVideos(deck, assets, single);
  const videos = new Map(
    backgroundVideos(looks).map((src) => [src, resolveVideo(src, assets, single)] as const),
  );
  const issues: Issue[] = [
    ...ext.issues,
    ...videoIssues(videos),
    ...slideVideos.issues,
    ...unsafeLayerIssues([...themeLayers, ...slideLayers], assets),
    ...strongLayerIssues(theme.theme.layers ?? [], {}),
  ];
  const videoUrl = (src: string): string | undefined => {
    const found = videos.get(src);
    return found !== undefined && 'url' in found ? found.url : undefined;
  };
  return { level, looks, ext, images, videos: slideVideos, videoUrl, issues };
}

/** Whether the page needs a media policy: a video background or a video file on a slide. */
export const usesVideo = (deck: Deck, looks: readonly Look[]): boolean =>
  deck.slides.length > 0 &&
  (looks.some((look) => look.background?.startsWith('video:') === true) ||
    deck.slides.some((slide) => slide.type === 'video' && slide.src !== undefined));
