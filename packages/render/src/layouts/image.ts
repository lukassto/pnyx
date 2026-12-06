// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { Slide } from '@pnyx/core';
import type { LayoutContext } from './context';
import { defineLayout } from './define';
import { head } from './parts';

type ImageSlide = Extract<Slide, { type: 'image' }>;

/** One figure: the picture or its placeholder, with frame, effect and caption. */
function shot(slide: ImageSlide, image: ImageSlide['images'][number], ctx: LayoutContext): Html {
  const ref = ctx.image(image.src);
  const frame = image.frame ?? slide.frame;
  const effect = image.effect ?? slide.effect;
  const framed = frame === 'browser' || frame === 'device';
  const picture =
    ref === undefined
      ? html`<div class="pnx-missing" role="img" aria-label="${text(image.alt)}"></div>`
      : html`<img src="${text(ref.url)}" alt="${text(image.alt)}" decoding="async" />`;
  const framedPicture =
    effect === 'duotone' ? html`<span class="pnx-duo">${picture}</span>` : picture;
  const bar =
    frame === 'browser'
      ? html`<div class="pnx-bar" aria-hidden="true"><i></i><i></i><i></i><b></b></div>`
      : NONE;
  const caption =
    image.caption === undefined ? NONE : html`<figcaption>${inline(image.caption)}</figcaption>`;
  return html`<figure class="pnx-shot"${frame === undefined ? NONE : html` data-frame="${text(frame)}"`}${effect === undefined ? NONE : html` data-effect="${text(effect)}"`} ${anim('zoom')}>
    ${framed ? html`<div class="pnx-media">${bar}${framedPicture}</div>` : framedPicture}${caption}
  </figure>`;
}

export const imageLayout = defineLayout('image', {
  fields: ['title', 'images', 'frame', 'effect'],
  css: `
.pnx-image .pnx-shots{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:var(--pnx-gap);width:100%;align-items:start}
.pnx-image .pnx-shot{margin:0;display:flex;flex-direction:column;gap:20px;min-width:0}
.pnx-image .pnx-shot img{display:block;width:100%;max-height:600px;object-fit:contain;object-position:top center;border-radius:var(--pnx-radius-image);border:var(--pnx-bd);background:var(--pnx-surface);box-shadow:0 24px 60px -24px color-mix(in srgb,var(--pnx-shade) 45%,transparent)}
.pnx-image .pnx-shots[data-count="1"] .pnx-shot img{max-height:640px}
.pnx-image figcaption{font-size:26px;line-height:1.3;color:var(--pnx-muted);text-align:center;text-wrap:balance}
.pnx-image .pnx-missing{aspect-ratio:16/10;border-radius:var(--pnx-radius-image);border:2px dashed var(--pnx-line)}
.pnx-image .pnx-media{position:relative;display:block;min-width:0}
.pnx-image [data-frame="none"] img{border:0;border-radius:0;box-shadow:none;background:none}
.pnx-image [data-frame="shadow"] img{border:0;box-shadow:0 44px 96px -32px color-mix(in srgb,var(--pnx-shade) 62%,transparent),0 14px 28px -14px color-mix(in srgb,var(--pnx-shade) 38%,transparent)}
.pnx-image [data-frame="round"] img{border-radius:64px;border:8px solid var(--pnx-surface);box-shadow:0 24px 60px -24px color-mix(in srgb,var(--pnx-shade) 45%,transparent)}
.pnx-image [data-frame="browser"] .pnx-media{overflow:hidden;border:var(--pnx-bd);border-radius:var(--pnx-radius-card);background:var(--pnx-surface);box-shadow:0 36px 80px -30px color-mix(in srgb,var(--pnx-shade) 55%,transparent)}
.pnx-image [data-frame="browser"] .pnx-bar{display:flex;align-items:center;gap:12px;height:64px;padding:0 24px;background:var(--pnx-bg-alt);border-bottom:var(--pnx-bd)}
.pnx-image [data-frame="browser"] .pnx-bar i{width:16px;height:16px;border-radius:50%;background:var(--pnx-line)}
.pnx-image [data-frame="browser"] .pnx-bar b{flex:1;height:26px;margin-left:18px;border-radius:13px;background:color-mix(in srgb,var(--pnx-line) 70%,transparent)}
.pnx-image [data-frame="device"] .pnx-media{padding:24px;border-radius:48px;background:color-mix(in srgb,var(--pnx-ink) 86%,var(--pnx-bg));box-shadow:0 36px 80px -30px color-mix(in srgb,var(--pnx-shade) 60%,transparent),inset 0 0 0 2px color-mix(in srgb,var(--pnx-bg) 30%,transparent)}
.pnx-image [data-frame="device"] .pnx-media::before{content:"";position:absolute;top:8px;left:50%;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:color-mix(in srgb,var(--pnx-bg) 40%,transparent)}
.pnx-image [data-frame="browser"] img,.pnx-image [data-frame="device"] img{border:0;box-shadow:none;border-radius:0}
.pnx-image [data-frame="device"] img{border-radius:26px}
.pnx-image .pnx-duo{display:block;position:relative;isolation:isolate;overflow:hidden;background:var(--pnx-accent);border-radius:var(--pnx-radius-image);box-shadow:0 24px 60px -24px color-mix(in srgb,var(--pnx-shade) 45%,transparent)}
.pnx-image .pnx-duo img{mix-blend-mode:multiply;filter:grayscale(1) contrast(1.12);border:0;border-radius:0;box-shadow:none}
.pnx-image .pnx-duo::after{content:"";position:absolute;inset:0;background:color-mix(in srgb,var(--pnx-accent) 34%,var(--pnx-paper-ink));mix-blend-mode:lighten;pointer-events:none}
.pnx-image [data-frame="browser"] .pnx-duo,.pnx-image [data-frame="device"] .pnx-duo{border-radius:0;box-shadow:none}
.pnx-image [data-frame="device"] .pnx-duo{border-radius:26px}`,
  render: (slide, ctx) =>
    html`${head(slide.title)}
      <div class="pnx-body">
        <div class="pnx-shots pnx-seq" data-count="${slide.images.length}">
          ${join(slide.images.map((image) => shot(slide, image, ctx)))}
        </div>
      </div>`,
});
