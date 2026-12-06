// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULT_ICONS } from '../icons/registry';
import type { IconRegistry } from '../icons/registry';
import { html, staticHtml } from './safe';
import type { Html } from './safe';

// Layouts render `:icon{...}` without knowing the deck's icon packs. They leave a placeholder
// that the slide renderer resolves against the registry in `ctx`. User text cannot forge one,
// because every `<` in text is escaped.
const PLACEHOLDER = /<pnx-icon-ref data-ref="([^"]*)"><\/pnx-icon-ref>/g;

/** The placeholder for an icon, resolved later by `resolveInlineIcons`. */
export function inlineIconRef(pack: string | undefined, name: string): Html {
  const ref = encodeURIComponent(pack === undefined ? name : `${pack}:${name}`);
  return staticHtml(`<pnx-icon-ref data-ref="${ref}"></pnx-icon-ref>`);
}

/** Replaces every placeholder with its icon. Names the registry lacks are returned, in order, once. */
export function resolveInlineIcons(
  markup: string,
  icons: IconRegistry,
): { markup: string; unknown: string[] } {
  const unknown = new Set<string>();
  const resolved = markup.replace(PLACEHOLDER, (_whole, encoded: string) => {
    const ref = decodeURIComponent(encoded);
    const bare = ref.slice(ref.indexOf(':') + 1);
    const found = icons.get(ref) ?? icons.get(bare);
    if (found === undefined) {
      unknown.add(ref);
      return '';
    }
    return html`<span class="pnx-inline-icon">${found}</span>`;
  });
  return { markup: resolved, unknown: [...unknown] };
}

/** Resolves placeholders against the built-in icons, for text outside a slide layout. */
export function withDefaultIcons(markup: Html): Html {
  return staticHtml(resolveInlineIcons(markup, DEFAULT_ICONS).markup);
}
