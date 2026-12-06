// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { escapeHtml } from '@pnyx/core';
import type { Look } from '@pnyx/core';
import { parseBackground } from '@pnyx/core';
import { html, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import type { ImageRef } from '../layouts/context';

const TOKENS: Readonly<Record<string, string>> = {
  accent: '--pnx-accent',
  bg: '--pnx-bg',
  ink: '--pnx-ink',
  muted: '--pnx-muted',
  surface: '--pnx-surface',
};

/** What a slide look adds to its `<section>`. */
export interface SlideLook {
  readonly classes: string;
  readonly attrs: Html;
  readonly align?: string;
  readonly density?: string;
  readonly background: Html;
  /** Background preset names and "media" when an image or video is used, for the CSS. */
  readonly used: readonly string[];
}

/** The look of a slide that sets nothing. */
export const NO_LOOK: SlideLook = { classes: '', attrs: NONE, background: NONE, used: [] };

const frameAttrs = (look: Look): Html => {
  const style = look.style;
  const vars = Object.entries(TOKENS)
    .map(([key, name]) => {
      const value = (style as Record<string, string | undefined> | undefined)?.[key];
      return value === undefined ? '' : `${name}:${value}`;
    })
    .filter((part) => part !== '');
  const parts = [
    look.transition === undefined ? NONE : html` data-transition="${text(look.transition)}"`,
    vars.length === 0 ? NONE : html` style="${text(vars.join(';'))}"`,
  ];
  return html`${parts[0] ?? NONE}${parts[1] ?? NONE}`;
};

/** The background layer for a parsed background, and the names the CSS needs for it. */
function backgroundLayer(
  bg: ReturnType<typeof parseBackground> | undefined,
  media: (src: string) => ImageRef | undefined,
  video: (src: string) => string | undefined,
): { background: Html; used: string[] } {
  const none = { background: NONE, used: [] };
  switch (bg?.kind) {
    case 'preset':
      return {
        background: html`<div class="pnx-bg" data-preset="${text(bg.name)}"></div>`,
        used: [bg.name],
      };
    case 'color':
      return {
        background: html`<div class="pnx-bg" style="background:${text(bg.value)}"></div>`,
        used: ['color'],
      };
    case 'image': {
      const ref = media(bg.src);
      if (ref === undefined) return none;
      return {
        background: html`<div class="pnx-bg"><img class="pnx-bg-media" src="${text(ref.url)}" alt=""></div>`,
        used: ['media'],
      };
    }
    case 'video': {
      const url = video(bg.src);
      if (url === undefined) return none;
      return {
        background: html`<div class="pnx-bg"><video class="pnx-bg-media" src="${text(url)}" autoplay muted loop playsinline></video></div>`,
        used: ['media'],
      };
    }
    default:
      return none;
  }
}

/**
 * Markup for the look of one slide. Tokens are validated colours from the schema and are checked
 * again by the escape; the background is a preset name, a colour or a resolved image or video.
 */
export function renderLook(
  look: Look,
  media: (src: string) => ImageRef | undefined,
  video: (src: string) => string | undefined,
): SlideLook {
  const bg = look.background === undefined ? undefined : parseBackground(look.background);
  const { background, used } = backgroundLayer(bg, media, video);
  const classes = look.class === undefined ? '' : ` ${escapeHtml(look.class)}`;
  const { align, density } = look.style ?? {};
  return {
    classes,
    attrs: frameAttrs(look),
    background,
    used,
    ...(align === undefined ? {} : { align }),
    ...(density === undefined ? {} : { density }),
  };
}
