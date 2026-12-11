// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { FRAMES } from './effects';

const S = '.pnx-scene';

/** Tones as one custom property, so every part reads its colour the same way. */
const TONES = `
${S} .pnx-sc{--t:var(--pnx-accent)}
${S} [data-tone="accent-alt"]{--t:var(--pnx-accent-alt)}
${S} [data-tone="good"]{--t:var(--pnx-good)}
${S} [data-tone="bad"]{--t:var(--pnx-bad)}
${S} [data-tone="muted"]{--t:var(--pnx-muted)}
${S} [data-tone="ink"]{--t:var(--pnx-ink)}
${S} [data-tone="accent"]{--t:var(--pnx-accent)}`;

/**
 * The canvas keeps the aspect of the scene and fits the body. Text sizes are canvas units turned
 * into container units, with a floor so no label drops below the size a stage can show.
 */
const FRAME = `
${S} .pnx-body{container-type:size;display:flex;flex-direction:column;align-items:center;justify-content:center}
${S} .pnx-sc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;width:100%;height:100%;min-height:0}
${S} .pnx-sc-box{position:relative;container-type:inline-size;width:min(100cqw,calc((100cqh - 92px)*var(--pnx-sc-ratio)));flex:none}
${S} .pnx-sc-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;z-index:1;pointer-events:none}
${S} .pnx-sc-node,${S} .pnx-sc-group,${S} .pnx-sc-lane{position:absolute;left:var(--x);top:var(--y);width:var(--w);height:var(--h);box-sizing:border-box}
${S} .pnx-sc-node,${S} .pnx-sc-group,${S} .pnx-sc-edge,${S} .pnx-sc-elabel{transition:opacity .45s var(--c-ease),visibility .45s,box-shadow .45s,transform .45s,border-color .45s,stroke-width .45s}`;

const NODES = `
${S} .pnx-sc-node{z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 14px;text-align:center;background:var(--pnx-surface);border:3px solid color-mix(in srgb,var(--t) calc(45% + var(--pnx-sc-on,0)*55%),transparent);border-radius:var(--pnx-radius-card);box-shadow:0 0 calc(var(--pnx-sc-on,0)*56px) calc(var(--pnx-sc-on,0)*4px) color-mix(in srgb,var(--t) 55%,transparent);transform:scale(calc(1 + var(--pnx-sc-on,0)*.04))}
${S} .pnx-sc-node[data-shape="pill"]{border-radius:999px}
${S} .pnx-sc-node[data-shape="circle"]{border-radius:50%}
${S} .pnx-sc-node[data-shape="label"]{background:none;border-color:transparent;box-shadow:none}
${S} .pnx-sc-node[data-shape="diamond"]{background:none;border:0;box-shadow:none;filter:drop-shadow(0 0 calc(var(--pnx-sc-on,0)*22px) var(--t))}
${S} .pnx-sc-node[data-shape="diamond"]::before,${S} .pnx-sc-node[data-shape="diamond"]::after{content:"";position:absolute;inset:0;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);z-index:-1}
${S} .pnx-sc-node[data-shape="diamond"]::before{background:color-mix(in srgb,var(--t) calc(55% + var(--pnx-sc-on,0)*45%),transparent)}
${S} .pnx-sc-node[data-shape="diamond"]::after{inset:5px;background:var(--pnx-surface)}
${S} .pnx-sc-node[data-shape="image"]{padding:0;overflow:hidden;justify-content:flex-end}
${S} .pnx-sc-node[data-style="outline"]{background:none}
${S} .pnx-sc-node[data-style="dashed"]{border-style:dashed}
${S} .pnx-sc-node[data-style="ghost"]{border-color:transparent;background:color-mix(in srgb,var(--t) 16%,transparent)}
${S} .pnx-sc-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
${S} .pnx-sc-label{font-family:var(--pnx-font-heading);font-weight:700;line-height:1.12;font-size:max(24px,calc(var(--pnx-sc-u)*var(--fs,30)))}
${S} .pnx-sc-sub{color:var(--pnx-muted);line-height:1.2;font-size:max(22px,calc(var(--pnx-sc-u)*22))}
${S} .pnx-sc-num{font-family:var(--pnx-font-mono);font-weight:700;color:var(--t);font-size:max(24px,calc(var(--pnx-sc-u)*36));line-height:1}
${S} .pnx-sc-node[data-shape="image"] .pnx-sc-label{width:100%;padding:8px 12px;background:color-mix(in srgb,var(--pnx-bg) 72%,transparent)}
${S} .pnx-sc-glow{position:absolute;inset:-8px;border-radius:inherit;display:none;opacity:0;pointer-events:none;box-shadow:0 0 0 3px var(--t),0 0 48px 10px color-mix(in srgb,var(--t) 70%,transparent);z-index:-1}
${S} .pnx-sc-node[data-shape="diamond"] .pnx-sc-glow,${S} .pnx-sc-node[data-shape="label"] .pnx-sc-glow{border-radius:50%}`;

const PARTS = `
${S} .pnx-sc-line{fill:none;stroke:color-mix(in srgb,var(--t) 80%,transparent);stroke-width:calc(4px + var(--pnx-sc-on,0)*3px);stroke-linecap:round;stroke-linejoin:round}
${S} .pnx-sc-head{fill:none;stroke:var(--t);stroke-width:4px;stroke-linecap:round;stroke-linejoin:round}
${S} .pnx-sc-edge[data-dashed] .pnx-sc-line{stroke-dasharray:4 14}
${S} .pnx-sc-edge[data-flow] .pnx-sc-line{stroke-dasharray:12 14;animation:pnx-sc-flow 1.1s linear infinite}
${S} .pnx-sc-elabel{position:absolute;left:var(--x);top:var(--y);z-index:3;transform:translate(-50%,-50%);padding:2px 12px;border-radius:999px;background:var(--pnx-bg);color:var(--t);font-family:var(--pnx-font-mono);font-weight:600;white-space:nowrap;font-size:max(22px,calc(var(--pnx-sc-u)*22))}
${S} .pnx-sc-run{display:none;fill:var(--t);offset-rotate:0deg;filter:drop-shadow(0 0 8px var(--t))}
${S} .pnx-sc-group{z-index:0;border:2px dashed color-mix(in srgb,var(--t) 50%,transparent);border-radius:calc(var(--pnx-radius-card) + 10px);background:color-mix(in srgb,var(--t) 5%,transparent)}
${S} .pnx-sc-group-label{position:absolute;left:18px;top:8px;color:var(--t);font-family:var(--pnx-font-mono);font-size:max(22px,calc(var(--pnx-sc-u)*20))}
${S} .pnx-sc-lane{z-index:0;border-top:2px solid color-mix(in srgb,var(--pnx-ink) 10%,transparent);background:linear-gradient(90deg,color-mix(in srgb,var(--t) 9%,transparent),transparent 40%)}
${S} .pnx-sc-lane-label{position:absolute;left:0;top:50%;width:var(--lw);transform:translateY(-50%);padding-left:12px;color:var(--t);font-family:var(--pnx-font-mono);text-transform:uppercase;letter-spacing:.08em;font-size:max(22px,calc(var(--pnx-sc-u)*22))}
${S} .pnx-sc-caps{display:grid;min-height:64px;align-items:center;text-align:center}
${S} .pnx-sc-cap,${S} .pnx-sc-sum{grid-area:1/1;display:none;margin:0;font-size:calc(34px*var(--pnx-scale-body));color:var(--pnx-muted)}`;

/** The slider: the second pane is clipped from the left at the divider, which a step or a drag moves. */
const SLIDER = `
@property --pnx-sc-v{syntax:"<number>";inherits:true;initial-value:50}
${S} .pnx-sc-node[data-shape="slider"]{padding:0;overflow:hidden;cursor:ew-resize;touch-action:none;transition:--pnx-sc-v .8s var(--c-ease)}
${S} .pnx-sc-pane{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:var(--pnx-surface)}
${S} .pnx-sc-pane[data-side="before"]{justify-content:flex-start;padding-left:6%}
${S} .pnx-sc-pane[data-side="after"]{justify-content:flex-end;padding-right:6%;background:color-mix(in srgb,var(--t) 22%,var(--pnx-surface));clip-path:inset(0 0 0 calc(var(--pnx-sc-v,50)*1%))}
${S} .pnx-sc-pane-label{position:relative;padding:6px 20px;border-radius:999px;background:color-mix(in srgb,var(--pnx-bg) 82%,transparent);font-family:var(--pnx-font-heading);font-weight:700;font-size:max(28px,calc(var(--pnx-sc-u)*44))}
${S} .pnx-sc-knob{position:absolute;top:0;bottom:0;left:calc(var(--pnx-sc-v,50)*1%);width:4px;margin-left:-2px;background:var(--t);box-shadow:0 0 18px var(--t)}
${S} .pnx-sc-knob::after{content:"";position:absolute;top:50%;left:50%;width:36px;height:36px;margin:-18px;border-radius:50%;background:var(--t)}`;

/** Text effects: typing behind a caret, and frames that a fixed set of keyframes shows in turn. */
function effects(): string {
  const frames = Array.from({ length: FRAMES }, (_v, j) => {
    const a = Math.round((j / FRAMES) * 10000) / 100;
    const b = Math.round(((j + 1) / FRAMES) * 10000) / 100;
    const last = j === FRAMES - 1;
    return `${S} .pnx-sc-fx>span:nth-child(${j + 1}){animation-name:pnx-sc-f${j}}@keyframes pnx-sc-f${j}{0%{opacity:0}${a}%{opacity:1}${last ? '' : `${b}%{opacity:0}`}100%{opacity:${last ? 1 : 0}}}`;
  }).join('');
  return `
${S} .pnx-sc-type{display:inline-block;overflow:hidden;white-space:nowrap;font-family:var(--pnx-font-mono);width:calc(var(--n)*1ch + 2px);border-right:3px solid var(--t)}
${S} .pnx-sc-fx{display:inline-grid}
${S} .pnx-sc-fx>span{grid-area:1/1;opacity:0}
${S} .pnx-sc-fx>span:last-child{opacity:1}
.pnx-slide.is-active${S} .pnx-sc-type{animation:pnx-sc-type var(--d) steps(var(--n)) both,pnx-sc-caret .9s step-end infinite}
.pnx-slide.is-active${S} .pnx-sc-fx>span{animation-duration:var(--d);animation-timing-function:step-end;animation-fill-mode:both}
${frames}`;
}

/** Entrances, idle loops and the moving dash, all paused by the presenter and off in reduced motion. */
const KEYFRAMES = `
@keyframes pnx-sc-in-fade{from{opacity:0}}
@keyframes pnx-sc-in-rise{from{opacity:0;transform:translateY(24px)}}
@keyframes pnx-sc-in-pop{0%{opacity:0;transform:scale(.6)}70%{opacity:1;transform:scale(1.08)}100%{transform:scale(1)}}
@keyframes pnx-sc-in-draw{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
@keyframes pnx-sc-flow{to{stroke-dashoffset:-26}}
@keyframes pnx-sc-type{from{width:0}}
@keyframes pnx-sc-caret{50%{border-right-color:transparent}}
@keyframes pnx-sc-pulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--t) 55%,transparent)}60%{box-shadow:0 0 0 22px transparent}}
@keyframes pnx-sc-halo{0%,100%{filter:drop-shadow(0 0 6px var(--t))}50%{filter:drop-shadow(0 0 26px var(--t))}}
@keyframes pnx-sc-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
.pnx-slide.is-active${S} .pnx-sc-node[data-idle="pulse"]{animation:pnx-sc-pulse 2.2s ease-out infinite}
.pnx-slide.is-active${S} .pnx-sc-node[data-idle="halo"]{animation:pnx-sc-halo 2.6s ease-in-out infinite}
.pnx-slide.is-active${S} .pnx-sc-node[data-idle="breathe"]{animation:pnx-sc-breathe 3.2s ease-in-out infinite}
.pnx-preview ${S} .pnx-sc-run,.pnx-preview ${S} .pnx-sc-glow,.pnx-thumb ${S} .pnx-sc-run,.pnx-thumb ${S} .pnx-sc-glow{display:none!important}
@supports not (offset-path:path("M0 0")){${S} .pnx-sc-run{display:none!important}}
@media (prefers-reduced-motion:reduce){${S} .pnx-sc *,${S} .pnx-sc-run,${S} .pnx-sc-glow{animation:none!important;transition:none!important}${S} .pnx-sc-run,${S} .pnx-sc-glow{display:none!important}${S} .pnx-sc-caps[data-sum] .pnx-sc-cap{display:none!important}${S} .pnx-sc-caps[data-sum] .pnx-sc-sum{display:block}}`;

/** The stylesheet of the `scene` layout. Per-scene timing lives in the scene's own style element. */
export const SCENE_CSS = [TONES, FRAME, NODES, PARTS, SLIDER, effects(), KEYFRAMES].join('');
