// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, join, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { head } from './parts';

export const timelineLayout = defineLayout('timeline', {
  fields: ['title', 'events'],
  css: `
.pnx-timeline .pnx-track{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:var(--pnx-gap);width:100%;padding-top:8px;min-height:70%}
.pnx-timeline .pnx-track::before{content:"";position:absolute;left:0;right:0;top:calc(8px + 80px + 20px*var(--pnx-k,1) - 1.5px);height:3px;background:linear-gradient(90deg,var(--pnx-accent),color-mix(in srgb,var(--pnx-accent) 20%,transparent))}
.pnx-timeline .pnx-event{position:relative;padding-right:12px}
.pnx-timeline .pnx-track[data-count="4"] .pnx-event{padding-left:36px;border-left:2px solid var(--pnx-line)}
.pnx-timeline .pnx-track[data-count="4"] .pnx-node{margin-left:calc(-20px*var(--pnx-k,1) - 1px)}
.pnx-timeline .pnx-when{display:block;height:80px;font-family:var(--pnx-font-mono);font-size:40px;letter-spacing:.04em;color:var(--pnx-accent);text-transform:uppercase}
.pnx-timeline .pnx-node{display:block;width:calc(40px*var(--pnx-k,1));height:calc(40px*var(--pnx-k,1));border-radius:50%;background:var(--pnx-bg);border:calc(7px*var(--pnx-k,1)) solid var(--pnx-accent);margin:0 0 56px;position:relative;z-index:1;box-shadow:0 0 0 8px var(--pnx-bg)}
.pnx-timeline .pnx-event:first-child .pnx-node{background:var(--pnx-accent)}
.pnx-timeline .pnx-event-title{font-family:var(--pnx-font-heading);font-size:calc(60px*var(--pnx-scale-title));line-height:1.1;font-weight:700;margin-bottom:20px;text-wrap:balance}
.pnx-timeline .pnx-track[data-count="5"] .pnx-event-title,.pnx-timeline .pnx-track[data-count="6"] .pnx-event-title{font-size:calc(46px*var(--pnx-scale-title))}
.pnx-timeline .pnx-track[data-count="5"] .pnx-event-text,.pnx-timeline .pnx-track[data-count="6"] .pnx-event-text{font-size:calc(34px*var(--pnx-scale-body))}
.pnx-timeline .pnx-track[data-count="5"] .pnx-when,.pnx-timeline .pnx-track[data-count="6"] .pnx-when{font-size:32px}
.pnx-timeline .pnx-event-text{font-size:calc(40px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted)}`,
  render: (slide) =>
    html`${head(slide.title)}
      <div class="pnx-body">
        <ol class="pnx-track pnx-seq" data-count="${slide.events.length}">
          ${join(
            slide.events.map(
              (event) =>
                html`<li class="pnx-event" ${anim()}>
                  <span class="pnx-when">${text(event.label)}</span><i class="pnx-node"></i>
                  <h3 class="pnx-event-title">${inline(event.title)}</h3>
                  ${
                    event.text === undefined
                      ? html``
                      : html`<p class="pnx-event-text">${inline(event.text)}</p>`
                  }
                </li>`,
            ),
          )}
        </ol>
      </div>`,
});
