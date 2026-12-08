// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { embedUrl, parseVideoRef, watchUrl } from '@pnyx/core';
import type { Slide, VideoProvider, VideoRef } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { LayoutContext } from './context';
import { defineLayout } from './define';
import { head } from './parts';

type VideoSlide = Extract<Slide, { type: 'video' }>;

const PROVIDER_NAME: Readonly<Record<VideoProvider, string>> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
};

/** The poster as an image, or undefined when there is none or the file is missing. */
function posterUrl(slide: VideoSlide, ctx: LayoutContext): string | undefined {
  return slide.poster === undefined ? undefined : ctx.image(slide.poster)?.url;
}

/** What shows where the video will play: the poster, or a plain panel with a label. */
function face(slide: VideoSlide, ctx: LayoutContext): Html {
  const poster = posterUrl(slide, ctx);
  const label = html`<span class="pnx-vid-label">${text(ctx.say('videoLabel'))}</span>`;
  if (poster === undefined) return html`<div class="pnx-vid-panel">${label}</div>`;
  // The speaker page marks the picture, so it is clear that no player runs there.
  return html`<img class="pnx-vid-poster" src="${text(poster)}" alt="" decoding="async" />${ctx.live ? NONE : label}`;
}

/** The local file in a player. The speaker page and a missing file get the poster and a label. */
function localPlayer(slide: VideoSlide, src: string, ctx: LayoutContext): Html {
  const file = ctx.video(src);
  if (!ctx.live || file === undefined) return face(slide, ctx);
  const poster = posterUrl(slide, ctx);
  return html`<video class="pnx-vid-el" data-pnx-live controls playsinline preload="metadata" controlslist="nodownload" disablepictureinpicture src="${text(file.url)}"${
    poster === undefined ? NONE : html` poster="${text(poster)}"`
  }${slide.muted === true ? html` muted` : NONE}${slide.loop === true ? html` loop` : NONE}${
    slide.autoplay === true ? html` data-pnx-autoplay` : NONE
  }></video>`;
}

/**
 * A video of a site. Nothing is requested before the click: the slide holds a picture, a play
 * button and a plain link. The runtime creates the frame from `data-pnx-embed` on click, and only
 * when the owner accepted the host. Without that, the slide is the picture and the link.
 */
function remotePlayer(slide: VideoSlide, ref: VideoRef, ctx: LayoutContext): Html {
  const range = { start: slide.start, end: slide.end };
  const armed = ctx.live && ctx.loads(slide);
  const name = PROVIDER_NAME[ref.provider];
  const label = ctx.say('videoOpen', { provider: name });
  return html`<div class="pnx-facade" data-state="${text(armed ? 'ready' : 'link')}"${
    armed
      ? html` data-pnx-embed="${text(embedUrl(ref, range))}" data-pnx-embed-title="${text(ctx.say('videoPlayer'))}"`
      : NONE
  }>
    ${face(slide, ctx)}
    ${
      armed
        ? html`<button type="button" class="pnx-facade-play" data-pnx-play aria-label="${text(ctx.say('videoPlay'))}">${ctx.icons.get('play') ?? NONE}</button>
          <span class="pnx-facade-note">${text(ctx.say('videoNeedsNetwork'))}</span>`
        : NONE
    }
    ${
      ctx.live
        ? html`<a class="pnx-facade-link" href="${text(watchUrl(ref, range))}" target="_blank" rel="noopener noreferrer">${text(label)}</a>`
        : NONE
    }
  </div>`;
}

function player(slide: VideoSlide, ctx: LayoutContext): Html {
  if (slide.src !== undefined) return localPlayer(slide, slide.src, ctx);
  const provider: VideoProvider = slide.youtube === undefined ? 'vimeo' : 'youtube';
  const value = slide.youtube ?? slide.vimeo ?? '';
  const ref = parseVideoRef(provider, value, slide.hash);
  return ref === undefined ? face(slide, ctx) : remotePlayer(slide, ref, ctx);
}

export const videoLayout = defineLayout('video', {
  fields: [
    'title',
    'src',
    'youtube',
    'vimeo',
    'hash',
    'poster',
    'start',
    'end',
    'autoplay',
    'muted',
    'loop',
    'caption',
    'frame',
    'effect',
  ],
  css: `
.pnx-video .pnx-vid{margin:0;display:flex;flex-direction:column;align-items:center;gap:20px;width:100%}
.pnx-video .pnx-media{position:relative;display:block;width:min(100%,1120px);aspect-ratio:16/9;overflow:hidden;border:var(--pnx-bd);border-radius:var(--pnx-radius-image);background:var(--pnx-surface);box-shadow:0 24px 60px -24px color-mix(in srgb,var(--pnx-shade) 45%,transparent)}
.pnx-video .pnx-vid-el,.pnx-video .pnx-vid-poster,.pnx-video .pnx-facade{position:absolute;inset:0;width:100%;height:100%;display:block}
.pnx-video .pnx-vid-el{object-fit:contain;background:var(--pnx-shade)}
.pnx-video .pnx-vid-poster{object-fit:cover}
.pnx-video .pnx-vid-panel{position:absolute;inset:0;display:grid;place-items:center;background:var(--pnx-bg-alt)}
.pnx-video .pnx-vid-label{color:var(--pnx-muted);font-family:var(--pnx-font-mono);font-size:32px}
.pnx-video .pnx-vid-poster+.pnx-vid-label{position:absolute;left:24px;bottom:20px;font-size:26px;padding:6px 16px;border-radius:999px;background:color-mix(in srgb,var(--pnx-bg) 80%,transparent)}
.pnx-video .pnx-facade iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--pnx-shade)}
.pnx-video .pnx-facade-play{position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;display:grid;place-items:center;border:0;border-radius:50%;background:var(--pnx-accent);color:var(--pnx-bg);cursor:pointer;box-shadow:0 20px 50px -18px color-mix(in srgb,var(--pnx-shade) 60%,transparent)}
.pnx-video .pnx-facade-play .pnx-ico{width:64px;height:64px;fill:currentColor;margin-left:8px}
.pnx-video .pnx-facade-note{position:absolute;left:24px;bottom:20px;font-size:26px;color:var(--pnx-muted);padding:6px 16px;border-radius:999px;background:color-mix(in srgb,var(--pnx-bg) 80%,transparent)}
.pnx-video .pnx-facade iframe{z-index:1}
.pnx-video .pnx-facade[data-playing] .pnx-facade-link{z-index:2;top:20px;bottom:auto}
.pnx-video .pnx-facade-link{position:absolute;right:24px;bottom:20px;font-size:28px;color:var(--pnx-accent);padding:6px 16px;border-radius:999px;background:color-mix(in srgb,var(--pnx-bg) 80%,transparent);text-decoration:none}
.pnx-video .pnx-facade[data-state="link"] .pnx-facade-link{left:50%;right:auto;bottom:auto;top:50%;transform:translate(-50%,-50%);font-size:40px;padding:20px 44px;background:var(--pnx-accent);color:var(--pnx-bg);font-weight:700}
.pnx-video figcaption{font-size:26px;line-height:1.3;color:var(--pnx-muted);text-align:center;text-wrap:balance}
.pnx-video [data-frame="none"] .pnx-media{border:0;border-radius:0;box-shadow:none;background:none}
.pnx-video [data-frame="round"] .pnx-media{border-radius:64px;border:8px solid var(--pnx-surface)}
.pnx-video [data-frame="shadow"] .pnx-media{border:0;box-shadow:0 44px 96px -32px color-mix(in srgb,var(--pnx-shade) 62%,transparent)}
.pnx-video [data-frame="browser"] .pnx-media{padding-top:64px}
.pnx-video [data-frame="browser"] .pnx-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:12px;height:64px;padding:0 24px;background:var(--pnx-bg-alt);border-bottom:var(--pnx-bd)}
.pnx-video [data-frame="browser"] .pnx-bar i{width:16px;height:16px;border-radius:50%;background:var(--pnx-line)}
.pnx-video [data-frame="browser"] .pnx-bar b{flex:1;height:26px;margin-left:18px;border-radius:13px;background:color-mix(in srgb,var(--pnx-line) 70%,transparent)}
.pnx-video [data-frame="browser"] .pnx-vid-el,.pnx-video [data-frame="browser"] .pnx-vid-poster,.pnx-video [data-frame="browser"] .pnx-facade{top:64px;height:calc(100% - 64px)}
.pnx-video [data-frame="device"] .pnx-media{padding:24px;border-radius:48px;background:color-mix(in srgb,var(--pnx-ink) 86%,var(--pnx-bg))}
.pnx-video [data-frame="device"] .pnx-vid-el,.pnx-video [data-frame="device"] .pnx-vid-poster,.pnx-video [data-frame="device"] .pnx-facade{inset:24px;width:calc(100% - 48px);height:calc(100% - 48px);border-radius:26px}`,
  render: (slide, ctx) => {
    const bar =
      slide.frame === 'browser'
        ? html`<div class="pnx-bar" aria-hidden="true"><i></i><i></i><i></i><b></b></div>`
        : NONE;
    return html`${head(slide.title)}
      <div class="pnx-body">
        <figure class="pnx-vid"${slide.frame === undefined ? NONE : html` data-frame="${text(slide.frame)}"`} ${anim('zoom')}>
          <div class="pnx-media" data-no-advance data-prevent-swipe>${bar}${player(slide, ctx)}</div>${
            slide.caption === undefined
              ? NONE
              : html`<figcaption>${inline(slide.caption)}</figcaption>`
          }
        </figure>
      </div>`;
  },
});
