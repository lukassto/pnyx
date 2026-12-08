// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { DiagramRequest } from '../diagram/types';
import type { IconRegistry } from '../icons/registry';
import type { ImageSet } from '../images/resolve';
import type { LayoutContext } from '../layouts/context';
import { message } from '../messages/catalog';
import type { VideoSet } from '../video/resolve';
import { slideLoads } from '@pnyx/core';
import type { NetworkPlan } from '@pnyx/core';
import { qrSvg } from '../qr/index';
import type { RenderInput } from '../types';

/** The render-call facts a layout context is made from. */
export interface LayoutContextInput {
  readonly input: RenderInput;
  readonly lang: string;
  readonly stage: { readonly w: number; readonly h: number };
  readonly icons: IconRegistry;
  readonly images: ImageSet;
  readonly videos: VideoSet;
  readonly network: NetworkPlan;
  /** False for the copy of the slides that the speaker page holds. */
  readonly live: boolean;
  /** Diagram slides by slide id, so the diagram port is asked for exactly these. */
  readonly diagrams: ReadonlyMap<string, DiagramRequest>;
}

/** The ports a layout may use, wired to this render call. */
export function createLayoutContext(args: LayoutContextInput): LayoutContext {
  const { input, lang, images } = args;
  const assets = input.assets ?? {};
  return {
    lang,
    stage: args.stage,
    icons: args.icons,
    highlight: input.highlight,
    image: (src) => images.resolve(src),
    video: (src) => args.videos.resolve(src),
    loads: (slide) => slideLoads(args.network, slide),
    live: args.live,
    qr: (url) => qrSvg(url, message(lang, 'qrLabel', { url })),
    say: (key, params) => message(lang, key, params),
    diagram: (id) => {
      const request = args.diagrams.get(id);
      const drawn = request === undefined ? undefined : input.diagrams?.(request);
      const file = assets[`diagrams/${id}.svg`];
      return drawn ?? (file === undefined ? undefined : new TextDecoder().decode(file));
    },
  };
}
