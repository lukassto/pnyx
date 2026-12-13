// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { MARK_DEFAULTS as M } from '../config/defaults';
import { html, text } from '../html/safe';
import type { Html } from '../html/safe';

/** A size in px at 1920 wide, grown with the canvas on a fill stage (`--pnx-k`, 1 on a fixed frame). */
const grown = (px: number): string => `calc(${px}px*var(--pnx-k,1))`;

/** Every declaration is `!important` and inline: a slide stylesheet cannot change one of them. */
const important = (pairs: Readonly<Record<string, string | number>>): string =>
  Object.entries(pairs)
    .map(([name, value]) => `${name}:${value}!important`)
    .join(';');

const boxStyle = (): string => {
  const [vertical, side] = M.corner.split('-') as ['top' | 'bottom', 'left' | 'right'];
  return important({
    position: 'absolute',
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    gap: grown(M.gap),
    [vertical]: grown(vertical === 'top' ? M.offset.top : M.offset.bottom),
    [side]: 'var(--pnx-pad,96px)',
    width: 'max-content',
    height: 'auto',
    margin: 0,
    padding: 0,
    color: 'var(--pnx-muted)',
    opacity: M.opacity,
    visibility: 'visible',
    transform: 'none',
    filter: 'none',
    'clip-path': 'none',
    mask: 'none',
    'mix-blend-mode': 'normal',
    overflow: 'visible',
    'pointer-events': 'none',
    'z-index': M.zIndex,
  });
};

const wordStyle = important({
  display: 'block',
  font: `700 ${grown(M.fontSize)}/1 var(--pnx-font-heading)`,
  'letter-spacing': '.04em',
  color: 'inherit',
  opacity: 1,
  visibility: 'visible',
});

const logoStyle = important({
  display: 'block',
  height: grown(M.logoHeight),
  width: 'auto',
  opacity: 1,
  visibility: 'visible',
});

/**
 * The corner mark: the logo mark with the wordmark beside it, in the theme's muted text colour. It sits last in the slide, so it
 * wins every tie in stacking order, and it has no link: a deck never navigates anywhere. `label`
 * is the localized "Made with pnyx".
 */
export function markHtml(label: string): Html {
  return html`<div
    class="pnx-watermark"
    data-pnx-watermark
    data-corner="${text(M.corner)}"
    role="img"
    aria-label="${text(label)}"
    title="${text(label)}"
    style="${text(boxStyle())}"
  >
    <svg
      viewBox="${text(M.viewBox)}"
      aria-hidden="true"
      focusable="false"
      style="${text(logoStyle)}"
    >
      <path fill="currentColor" fill-rule="evenodd" d="${text(M.path)}" />
    </svg>
    <span aria-hidden="true" style="${text(wordStyle)}">${text(M.word)}</span>
  </div>`;
}
