// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isSafeUrl } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { displayUrl, head } from './parts';

const wrap = (url: string, inner: Html): Html =>
  isSafeUrl(url)
    ? html`<a class="pnx-link" ${anim()} href="${text(url)}" rel="noopener noreferrer">${inner}</a>`
    : html`<div class="pnx-link" ${anim()}>${inner}</div>`;

export const linksLayout = defineLayout('links', {
  fields: ['title', 'links'],
  css: `
.pnx-links .pnx-link-list{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--pnx-gap);width:100%;min-height:76%;grid-auto-rows:1fr}
.pnx-links .pnx-link-list[data-count="2"],.pnx-links .pnx-link-list[data-count="3"]{grid-template-columns:1fr}
.pnx-links .pnx-link{display:flex;flex-direction:column;gap:10px;justify-content:center;padding:36px 48px;background:var(--pnx-surface);border:var(--pnx-bd);border-left:6px solid var(--pnx-accent);border-radius:var(--pnx-radius-card);color:inherit;text-decoration:none;min-width:0}
.pnx-links .pnx-link-list[data-count="7"] .pnx-link,.pnx-links .pnx-link-list[data-count="8"] .pnx-link{padding:18px 32px;gap:4px}
.pnx-links .pnx-link-list[data-count="7"] .pnx-link-label,.pnx-links .pnx-link-list[data-count="8"] .pnx-link-label{font-size:calc(38px*var(--pnx-scale-title))}
.pnx-links .pnx-link-list[data-count="7"] .pnx-link-url,.pnx-links .pnx-link-list[data-count="8"] .pnx-link-url{font-size:28px}
.pnx-links .pnx-link-list[data-count="7"] .pnx-link-note,.pnx-links .pnx-link-list[data-count="8"] .pnx-link-note{font-size:30px}
.pnx-links .pnx-link-label{font-family:var(--pnx-font-heading);font-size:calc(52px*var(--pnx-scale-title));line-height:1.1;font-weight:700}
.pnx-links .pnx-link-url{font-family:var(--pnx-font-mono);font-size:32px;color:var(--pnx-accent);overflow-wrap:anywhere}
.pnx-links .pnx-link-note{font-size:34px;line-height:1.3;color:var(--pnx-muted)}`,
  render: (slide) =>
    html`${head(slide.title)}
      <div class="pnx-body">
        <div class="pnx-link-list pnx-seq" data-count="${slide.links.length}">
          ${join(
            slide.links.map((link) =>
              wrap(
                link.url,
                html`<span class="pnx-link-label">${inline(link.label)}</span
                  ><span class="pnx-link-url">${text(displayUrl(link.url))}</span>${
                    link.note === undefined
                      ? NONE
                      : html`<span class="pnx-link-note">${inline(link.note)}</span>`
                  }`,
              ),
            ),
          )}
        </div>
      </div>`,
});
