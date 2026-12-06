// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isSafeUrl, parseInline } from '@pnyx/core';
import type { InlineNode } from '@pnyx/core';
import { inlineIconRef } from './inline-icons';
import { html, join, NONE, text } from './safe';
import type { Html } from './safe';

interface InlineOptions {
  /** Turn line breaks in text into `<br>`. Used for notes and multi-line fields. */
  breaks?: boolean;
}

function renderNode(node: InlineNode, options: InlineOptions): Html {
  switch (node.t) {
    case 'text':
      return options.breaks === true ? join(node.v.split('\n').map(text), '<br>') : text(node.v);
    case 'code':
      return html`<code>${text(node.v)}</code>`;
    case 'strong':
      return html`<strong>${renderNodes(node.c, options)}</strong>`;
    case 'em':
      return html`<em>${renderNodes(node.c, options)}</em>`;
    case 'icon':
      return inlineIconRef(node.pack, node.name);
    case 'link':
      // Core already refuses unsafe targets. Checking again keeps this function safe on its own.
      return isSafeUrl(node.href)
        ? html`<a href="${text(node.href)}" rel="noopener noreferrer"
            >${renderNodes(node.c, options)}</a
          >`
        : renderNodes(node.c, options);
  }
}

function renderNodes(nodes: readonly InlineNode[], options: InlineOptions = {}): Html {
  return join(nodes.map((node) => renderNode(node, options)));
}

/**
 * Display text in the inline subset (bold, italic, code, link) as safe markup. Icons stay
 * placeholders until `resolveInlineIcons` runs.
 */
export function inline(source: string | undefined, options: InlineOptions = {}): Html {
  return source === undefined ? NONE : renderNodes(parseInline(source).nodes, options);
}
