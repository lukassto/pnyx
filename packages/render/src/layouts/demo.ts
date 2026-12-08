// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { inlineToPlain, parseInline, parseOrigin } from '@pnyx/core';
import type { Slide } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { LayoutContext } from './context';
import { defineLayout } from './define';
import { displayUrl, kicker } from './parts';

type DemoSlide = Extract<Slide, { type: 'demo' }>;

/** The name of the demo as plain text, for the title of the frame. Inline markup would show as raw characters. */
const title = (slide: DemoSlide, ctx: LayoutContext): string =>
  slide.title === undefined ? ctx.say('demoLabel') : inlineToPlain(parseInline(slide.title).nodes);

/**
 * The button that opens the demo. It is a plain link that works without a script, in a new
 * window and without the opener. With the mode `embed` and an accepted host, the runtime shows the
 * page inside the deck instead; the address stays in the link as the way out.
 */
function opener(slide: DemoSlide, url: string, ctx: LayoutContext): Html {
  const embed = slide.mode === 'embed' && ctx.live && ctx.loads(slide);
  return html`<a class="pnx-demo-open" ${anim()} href="${text(url)}" target="_blank" rel="noopener noreferrer" data-pnx-demo="${text(embed ? 'embed' : 'window')}"${
    embed
      ? html` data-pnx-embed="${text(url)}" data-pnx-embed-title="${text(title(slide, ctx))}"`
      : NONE
  }>${text(ctx.say('demoOpen'))}</a>`;
}

export const demoLayout = defineLayout('demo', {
  fields: ['title', 'kicker', 'url', 'mode', 'app', 'text', 'qr'],
  css: `
.pnx-demo .pnx-frame{flex-direction:row;align-items:center;gap:112px}
.pnx-demo .pnx-demo-text{flex:1;min-width:0}
.pnx-demo .pnx-hero{font-size:calc(var(--pnx-fs-h1)*1);line-height:1.05}
.pnx-demo .pnx-lead{margin-top:32px;font-size:calc(40px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted);text-wrap:pretty}
.pnx-demo .pnx-demo-app{margin-top:40px;display:inline-block;padding:20px 36px;border-radius:var(--pnx-radius-card);background:var(--pnx-surface);border:var(--pnx-bd);font-family:var(--pnx-font-heading);font-size:calc(40px*var(--pnx-scale-body));font-weight:700}
.pnx-demo .pnx-url{margin-top:40px;display:block;font-family:var(--pnx-font-mono);font-size:30px;color:var(--pnx-accent);overflow-wrap:anywhere}
.pnx-demo .pnx-demo-actions{margin-top:48px;display:flex;align-items:center;gap:32px}
.pnx-demo .pnx-demo-open{display:inline-block;padding:24px 56px;border-radius:var(--pnx-radius-card);background:var(--pnx-accent);color:var(--pnx-bg);font-size:calc(40px*var(--pnx-scale-body));font-weight:700;text-decoration:none}
.pnx-demo .pnx-demo-hint{font-family:var(--pnx-font-mono);font-size:30px;color:var(--pnx-muted)}
.pnx-demo .pnx-qr-card{flex:0 0 520px;width:520px;height:520px;padding:32px;background:var(--pnx-paper);color:var(--pnx-paper-ink);border-radius:calc(var(--pnx-radius-card)*.8)}
.pnx-demo .pnx-qr-svg{width:100%;height:100%;display:block}`,
  render: (slide, ctx) => {
    const target =
      slide.url === undefined ? undefined : parseOrigin(slide.url, RENDER_DEFAULTS.demo.maxUrl);
    // Only a public address gets a code: the audience cannot reach this computer.
    const isPublic = target?.public === true;
    const svg =
      slide.qr === true && isPublic && slide.url !== undefined ? ctx.qr(slide.url) : undefined;
    return html`<div class="pnx-demo-text">
        ${kicker(slide.kicker)}${
          slide.title === undefined
            ? NONE
            : html`<h1 class="pnx-hero" ${anim()}>${inline(slide.title)}</h1>`
        }${
          slide.text === undefined
            ? NONE
            : html`<p class="pnx-lead" ${anim()}>${inline(slide.text)}</p>`
        }${
          slide.app === undefined
            ? NONE
            : html`<p class="pnx-demo-app" ${anim()}>${text(ctx.say('demoSwitch', { app: slide.app }))}</p>`
        }${
          slide.url === undefined || target === undefined
            ? NONE
            : html`<p class="pnx-url" ${anim()}>${text(displayUrl(slide.url))}</p>
              <div class="pnx-demo-actions">${opener(slide, slide.url, ctx)}<span class="pnx-demo-hint">${text(ctx.say('demoHint'))}</span></div>`
        }
      </div>
      ${svg === undefined ? NONE : html`<div class="pnx-qr-card" ${anim('zoom')}>${svg}</div>`}`;
  },
});
