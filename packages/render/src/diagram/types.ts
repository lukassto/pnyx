// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { DiagramKind } from '@pnyx/core';

/** The theme colours and fonts a diagram is drawn with, as the theme file spells them. */
export interface DiagramTokens {
  readonly mode: 'light' | 'dark';
  readonly bg: string;
  readonly bgAlt: string;
  readonly surface: string;
  readonly ink: string;
  readonly muted: string;
  readonly dim: string;
  readonly accent: string;
  readonly accentAlt: string;
  readonly good: string;
  readonly bad: string;
  readonly line: string;
  /** CSS font stacks, for the text measurement of the renderer. */
  readonly fontBody: string;
  readonly fontHeading: string;
}

/** What a renderer needs to draw one diagram. Everything that changes the picture is in here. */
export interface DiagramRequest {
  readonly slide: string;
  readonly source: string;
  readonly kind: DiagramKind;
  readonly tokens: DiagramTokens;
  /** The area on the slide in px, at the 1920 wide stage. */
  readonly size: { readonly w: number; readonly h: number };
  /** The theme fonts as woff2 base64, so the renderer measures text with the real glyphs. */
  readonly fonts: readonly {
    readonly family: string;
    readonly data: string;
    readonly weights: readonly [number, number];
  }[];
}

/**
 * Port for diagrams. Render stays pure and synchronous, so the caller draws every diagram first
 * (see `diagramRequests`) and passes a lookup. Returns one SVG string, which render sanitizes
 * again, or undefined when no picture is available.
 */
export type DiagramPort = (request: DiagramRequest) => string | undefined;
