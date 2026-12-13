// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { DeckLayout } from './logic/layout';

/** Shape of the JSON in `<script id="pnx-data">`, produced by @pnyx/render. */
export interface TbSlide {
  readonly id: string;
  readonly index: number;
  readonly type: string;
  readonly title: string;
  readonly timingSec: number;
  /** Build steps of this slide, computed at build time. When absent the runtime counts `data-build`. */
  readonly steps?: number;
  readonly notesHtml: string;
  readonly notesText: string;
  /** How a demo slide opens. Only set on demo slides. */
  readonly demo?: 'window' | 'embed';
  /** The checked address of a demo slide, so the speaker page can open it. */
  readonly demoUrl?: string;
}

/** The deck data the page reads from its JSON element. */
export interface TbData {
  readonly v: 1;
  readonly deckId: string;
  readonly title: string;
  readonly lang: string;
  /**
   * The stage size. A `fill` stage carries `fill`, the range it follows the window in, and its
   * `w` and `h` are the size of exports and the speaker preview.
   */
  readonly aspect: {
    readonly w: number;
    readonly h: number;
    readonly fill?: {
      readonly w: number;
      readonly h: number;
      readonly min: number;
      readonly max: number;
    };
  };
  readonly durationSec: number;
  readonly theme: { readonly name: string; readonly scheme: 'light' | 'dark' };
  readonly slides: readonly TbSlide[];
  /** Theme variants the page carries CSS for (`html[data-theme]`). The theme switch shows only with two or more. */
  readonly variants?: readonly { readonly id: string; readonly label: string }[];
  /** The origins the page may frame, set by the owner of the deck at build time. */
  readonly network?: { readonly hosts: readonly string[] };
  /** What the deck suggests for the arrangement of the speaker page. */
  readonly presenter?: DeckLayout;
  readonly ui: Readonly<Record<string, string>>;
}

/** Time and timers as a port, so tests control them. */
export interface Clock {
  now(): number;
  /** Repeat `fn` every `ms`. Returns a stop function. */
  every(ms: number, fn: () => void): () => void;
  /** Run `fn` once after `ms`. Returns a cancel function. */
  after(ms: number, fn: () => void): () => void;
}

/** Narrow storage port (the subset of Storage that runtime uses). */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}
