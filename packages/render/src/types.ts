// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Deck, Issue, Theme } from '@pnyx/core';
import type { ExtensionFiles, ThemePack } from './extend/types';
import type { IconRegistry } from './icons/registry';
import type { DiagramPort } from './diagram/types';
import type { LayoutRegistry } from './layouts/registry';

/** Files by deck-relative path, for example `images/overview.png`. */
export type AssetMap = Readonly<Record<string, Uint8Array>>;

/** The colour class of a code token. */
export type TokenKind =
  | 'keyword'
  | 'key'
  | 'string'
  | 'comment'
  | 'number'
  | 'function'
  | 'type'
  | 'punctuation'
  | 'variable';

/** A run of code text with its class, or plain when `kind` is absent. */
export interface CodeToken {
  readonly text: string;
  readonly kind?: TokenKind;
}

/**
 * Port for syntax highlighting. Render stays pure and synchronous, so a caller passes a function
 * that was prepared earlier (see `@pnyx/render/shiki`). Returns lines of tokens, or undefined
 * for an unknown language, which renders as plain text.
 */
export type HighlightPort = (
  code: string,
  language: string,
) => readonly (readonly CodeToken[])[] | undefined;

/** A font file ready to embed or to write next to the pages. */
export interface ResolvedFont {
  readonly id: string;
  readonly family: string;
  readonly file: string;
  readonly weights: readonly [number, number];
  readonly cyrillic: boolean;
  /** The woff2 file as base64. */
  readonly data: string;
}

/** A validated theme with its font files attached. Create it with `resolveTheme`. */
export interface ResolvedTheme {
  readonly name: string;
  readonly theme: Theme;
  readonly fonts: readonly ResolvedFont[];
  readonly warnings: readonly Issue[];
}

/** Output switches of one render call. */
export interface RenderOptions {
  /** One self-contained index.html and notes.html with CSS, JS, fonts and images inlined. */
  singleFile?: boolean;
  /** Static print mode: all slides stacked, no animation. */
  print?: boolean;
  /** URL prefix of the assets folder in multi-file output. Default `assets/`. */
  assetBase?: string;
  /** Allow a connection to the dev server for live reload. */
  liveReload?: boolean;
  /** Overrides the aspect ratio of the deck and the theme. `fill` takes the shape of the window. */
  aspect?: '16:9' | '16:10' | '4:3' | 'fill';
  /**
   * The window size in px that exports, print and the speaker preview of a `fill` deck use.
   * Default 2560 x 1440. A fixed frame keeps its own size and ignores it.
   */
  size?: { readonly w: number; readonly h: number };
  /** Text and layout size on a `fill` stage, from 0.75 to 1.333. It wins over the deck and the theme. */
  typeScale?: number;
  /** Colour scheme: the theme colours (default) or its `colorsAlt` overrides. */
  scheme?: 'primary' | 'alt';
  /** `false` leaves the pnyx mark out. Default `true`. */
  watermark?: boolean;
  /**
   * Hosts the owner accepts a deck to load content from: the presets `youtube` and `vimeo` or exact
   * origins. Without it a deck loads nothing and its video and demo slides show links.
   */
  network?: {
    readonly accept: readonly string[];
    /** Where each entry of `accept` came from, for the notice. Entries without one show no source. */
    readonly sources?: Readonly<Record<string, string>>;
  };
}

/** Everything `renderDeck` reads. All fields besides the deck and the theme are optional ports or files. */
export interface RenderInput {
  readonly deck: Deck;
  readonly theme: ResolvedTheme;
  readonly options?: RenderOptions;
  /** Images and logos referenced by the deck. */
  readonly assets?: AssetMap;
  readonly highlight?: HighlightPort;
  /** Pictures of `diagram` slides. Without it, `assets` may hold `diagrams/<slide id>.svg`, else a placeholder is drawn. */
  readonly diagrams?: DiagramPort;
  /** Layouts of the project or the theme, applied before the built-in ones. */
  readonly layouts?: LayoutRegistry;
  readonly icons?: IconRegistry;
  /** Files of the project: layouts, components, icons, `custom.css`, scripts. Gated by the trust level. */
  readonly project?: ExtensionFiles;
  /** A theme pack applied under the project files. See `applyTheme`. */
  readonly pack?: ThemePack;
}

/** One file the caller writes, by path relative to the output folder. */
export interface OutputFile {
  readonly path: string;
  readonly content: string | Uint8Array;
  readonly contentType: string;
}

/** The files of a render and where its two pages are. */
export interface RenderOutput {
  readonly files: readonly OutputFile[];
  readonly entry: 'index.html';
  readonly notes: 'notes.html';
  /** Warnings that did not stop the build. */
  readonly warnings: readonly Issue[];
  /** What the deck needs from the network and what the owner accepted, as origins. */
  readonly network: {
    readonly accepted: readonly string[];
    readonly unused: readonly string[];
    readonly blocked: readonly string[];
  };
}
