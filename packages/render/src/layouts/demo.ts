// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { inlineToPlain, parseInline, parseOrigin } from '@pnyx/core';
import type { Slide } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { anim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { LayoutContext } from './context';
import { commandPanel } from './command';
import { defineLayout } from './define';
import { fitAttr } from './fit';
import { displayUrl } from './parts';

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

/**
 * A stage moment: a live dot before the kicker, the title large, the address and the command calm
 * in monospace. The way to open the demo stays a small outlined link, since the presenter uses U.
 */
const CSS = `
.pnx-demo .pnx-frame{flex-direction:row;align-items:center;gap:112px}
.pnx-demo .pnx-demo-text{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start}
.pnx-demo .pnx-kicker{display:flex;align-items:center;gap:20px}
.pnx-demo .pnx-kicker.pnx-demo-kicker::before{content:none}
.pnx-demo .pnx-demo-dot{flex:none;width:calc(16px*var(--pnx-k,1));height:calc(16px*var(--pnx-k,1));border-radius:50%;background:var(--pnx-accent);box-shadow:0 0 0 6px color-mix(in srgb,var(--pnx-accent) 22%,transparent);animation:pnx-demo-live 2.4s ease-in-out infinite}
@keyframes pnx-demo-live{50%{box-shadow:0 0 0 12px color-mix(in srgb,var(--pnx-accent) 0%,transparent)}}
@media (prefers-reduced-motion:reduce){.pnx-demo .pnx-demo-dot{animation:none}}
.pnx-demo .pnx-hero{max-width:1500px}
.pnx-demo .pnx-lead{margin-top:36px;max-width:1400px;font-size:calc(40px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted);text-wrap:pretty}
.pnx-demo .pnx-demo-stage{margin-top:56px;display:flex;flex-direction:column;align-items:flex-start;gap:20px;max-width:100%}
.pnx-demo .pnx-demo-app{display:inline-flex;align-items:center;gap:16px;font-family:var(--pnx-font-heading);font-size:calc(40px*var(--pnx-scale-body));font-weight:700;color:var(--pnx-ink)}
.pnx-demo .pnx-demo-app::before{content:"";width:34px;height:3px;background:var(--pnx-accent)}
.pnx-demo .pnx-url{display:block;font-family:var(--pnx-font-mono);font-size:40px;line-height:1.2;color:var(--pnx-ink);overflow-wrap:anywhere}
.pnx-demo .pnx-url::before{content:"";display:inline-block;width:.5em;height:.5em;margin-right:.45em;border:solid var(--pnx-accent);border-width:4px 4px 0 0;transform:translateY(-.06em) rotate(45deg)}

.pnx-demo .pnx-cmd{font-size:32px;padding:22px 32px;min-width:min(100%,900px);max-width:1400px}
.pnx-demo .pnx-demo-actions{margin-top:48px;display:flex;align-items:center;gap:24px;font-size:24px;color:var(--pnx-muted)}
.pnx-demo .pnx-demo-open{display:inline-flex;align-items:center;gap:12px;padding:12px 26px;border-radius:var(--pnx-radius-button);border:var(--pnx-bd);color:var(--pnx-muted);font-size:24px;font-weight:600;text-decoration:none;letter-spacing:.02em}
.pnx-demo .pnx-demo-open::after{content:"";width:.42em;height:.42em;border:solid currentColor;border-width:3px 3px 0 0;transform:rotate(45deg)}
.pnx-demo .pnx-demo-hint{font-family:var(--pnx-font-mono);font-size:24px;color:var(--pnx-dim,var(--pnx-muted));letter-spacing:.06em}
.pnx-demo .pnx-qr-card{flex:0 0 520px;width:520px;height:520px;padding:32px;background:var(--pnx-paper);color:var(--pnx-paper-ink);border-radius:calc(var(--pnx-radius-card)*.8)}
.pnx-demo .pnx-qr-svg{width:100%;height:100%;display:block}`;

/** The cue to switch programs, the address and the command: what the audience reads. */
function stage(slide: DemoSlide, shown: boolean, ctx: LayoutContext): Html {
  const parts = [
    slide.app === undefined
      ? NONE
      : html`<p class="pnx-demo-app">${text(ctx.say('demoSwitch', { app: slide.app }))}</p>`,
    slide.url === undefined || !shown
      ? NONE
      : html`<p class="pnx-url">${text(displayUrl(slide.url))}</p>`,
    commandPanel(slide.command),
  ];
  if (slide.app === undefined && !shown && slide.command === undefined) return NONE;
  return html`<div class="pnx-demo-stage" ${anim()}>${join(parts)}</div>`;
}

export const demoLayout = defineLayout('demo', {
  fields: ['title', 'kicker', 'url', 'mode', 'app', 'text', 'command', 'qr'],
  css: CSS,
  render: (slide, ctx) => {
    const target =
      slide.url === undefined ? undefined : parseOrigin(slide.url, RENDER_DEFAULTS.demo.maxUrl);
    // Only a public address gets a code: the audience cannot reach this computer.
    const isPublic = target?.public === true;
    const svg =
      slide.qr === true && isPublic && slide.url !== undefined ? ctx.qr(slide.url) : undefined;
    const shown = target !== undefined;
    return html`<div class="pnx-demo-text">
        <p class="pnx-kicker pnx-demo-kicker" ${anim()}>
          <span class="pnx-demo-dot" aria-hidden="true"></span>${slide.kicker === undefined ? text(ctx.say('demoLabel')) : inline(slide.kicker)}
        </p>${
          slide.title === undefined
            ? NONE
            : html`<h1 class="pnx-hero" ${anim()}${fitAttr(slide.title, 'hero')}>${inline(slide.title)}</h1>`
        }${
          slide.text === undefined
            ? NONE
            : html`<p class="pnx-lead" ${anim()}>${inline(slide.text)}</p>`
        }${stage(slide, shown, ctx)}${
          slide.url === undefined || !shown
            ? NONE
            : html`<div class="pnx-demo-actions">${opener(slide, slide.url, ctx)}<span class="pnx-demo-hint">${text(ctx.say('demoHint'))}</span></div>`
        }
      </div>
      ${svg === undefined ? NONE : html`<div class="pnx-qr-card" ${anim('zoom')}>${svg}</div>`}`;
  },
});
