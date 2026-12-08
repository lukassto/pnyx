// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Html } from '../html/safe';
import type { IconRegistry } from '../icons/registry';
import type { HighlightPort } from '../types';
import type { RenderMessageKey } from '../messages/catalog';
import type { VideoFile } from '../video/resolve';
import type { Slide } from '@pnyx/core';

/** A resolved image: the URL to put in `src` and what is known about the file. */
export interface ImageRef {
  readonly url: string;
  readonly width?: number;
  readonly height?: number;
}

/** Everything a layout may use. Layouts never reach outside it. */
export interface LayoutContext {
  readonly lang: string;
  /** Stage size in px, so a layout that draws SVG can fit its viewBox to the aspect ratio. */
  readonly stage?: { readonly w: number; readonly h: number };
  /** Diagram SVG for a slide, from the port or the assets. Undefined when none was supplied. */
  diagram?(slide: string): string | undefined;
  readonly icons: IconRegistry;
  readonly highlight: HighlightPort | undefined;
  image(src: string): ImageRef | undefined;
  /** A local video file of a video slide, or undefined when it is missing or invalid. */
  video(src: string): VideoFile | undefined;
  /** Whether the page may load the content of this slide: its host was named by the owner. */
  loads(slide: Slide): boolean;
  /**
   * True on the deck page. The speaker page shows posters and labels only, so it never holds a
   * video file or the address of a frame.
   */
  readonly live: boolean;
  /** QR code as inline SVG, or undefined when the address is too long. */
  qr(url: string): Html | undefined;
  say(key: RenderMessageKey, params?: Readonly<Record<string, string>>): string;
}
