// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { AnimationPreset } from './animations';

/**
 * Animation presets beyond the five in the runtime stylesheet. Each one is keyframes only, so a
 * theme or a project can add more the same way. A preset is emitted only when a slide uses it.
 * `typewriter`, `count-up`, `stagger`, `spotlight` and the preparation of `draw-svg` are driven by
 * the runtime, which finds them by the same `data-anim` name.
 */
export const KEYFRAME_PRESETS: Readonly<Record<string, AnimationPreset>> = {
  'slide-right': { keyframes: 'from{opacity:0;transform:translateX(-64px)}' },
  'slide-up': { keyframes: 'from{opacity:0;transform:translateY(72px)}' },
  pop: {
    keyframes:
      '0%{opacity:0;transform:scale(.8)}70%{transform:scale(1.04)}100%{opacity:1;transform:none}',
  },
  marquee: { keyframes: 'from{transform:translateX(0)}to{transform:translateX(-50%)}' },
  draw: { keyframes: 'to{stroke-dashoffset:0}' },
};

/** Names a slide may use in `data-anim`, with the five of the runtime stylesheet. */
export const KNOWN_PRESETS: ReadonlySet<string> = new Set([
  'fade-in',
  'fade-up',
  'slide-left',
  'zoom',
  'blur-in',
  'typewriter',
  'count-up',
  'draw-svg',
  'stagger',
  'spotlight',
  'marquee',
  'parallax-tilt',
  'slide-right',
  'slide-up',
  'pop',
]);

/** Rules that go with the keyframes: durations, loops, hover and the spotlight layer. */
const RULES: Readonly<Record<string, string>> = {
  'slide-right': '[data-anim-run][data-anim="slide-right"]{animation-name:pnx-a-slide-right}',
  'slide-up': '[data-anim-run][data-anim="slide-up"]{animation-name:pnx-a-slide-up}',
  pop: '[data-anim-run][data-anim="pop"]{animation-name:pnx-a-pop}',
  marquee:
    '[data-anim="marquee"]{display:flex;width:max-content}[data-anim-run][data-anim="marquee"]{animation-name:pnx-a-marquee;animation-duration:var(--pnx-anim-duration,20s);animation-timing-function:linear;animation-iteration-count:infinite;animation-fill-mode:none}',
  'parallax-tilt':
    '[data-anim="parallax-tilt"]{transition:transform .3s var(--c-ease,ease-out);will-change:transform}[data-anim="parallax-tilt"]:hover{transform:perspective(1100px) rotateX(3deg) rotateY(-5deg) scale(1.02)}',
  spotlight:
    '[data-anim="spotlight"]{position:relative;overflow:hidden}[data-anim="spotlight"]::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at var(--pnx-mx,50%) var(--pnx-my,50%),color-mix(in srgb,var(--pnx-accent) 28%,transparent),transparent 42%)}',
  'draw-svg':
    '[data-anim="draw-svg"][data-anim-prep] :is(path,line,polyline,polygon,circle,ellipse,rect){stroke-dasharray:1;stroke-dashoffset:1}[data-anim-run][data-anim="draw-svg"] :is(path,line,polyline,polygon,circle,ellipse,rect){animation:pnx-a-draw var(--pnx-anim-duration,1400ms) var(--c-ease,ease) var(--pnx-anim-delay,0ms) both}.pnx-static [data-anim="draw-svg"] *,.pnx-thumb [data-anim="draw-svg"] *,.pnx-preview [data-anim="draw-svg"] *{stroke-dasharray:none!important;stroke-dashoffset:0!important}',
  typewriter: '[data-anim-run][data-anim="typewriter"]{animation-name:pnx-a-fade}',
  'count-up': '[data-anim-run][data-anim="count-up"]{animation-name:pnx-a-fade}',
  stagger:
    '[data-anim-run][data-anim="stagger"]{animation:none}[data-anim="stagger"]:not([data-anim-run])>*{opacity:0}[data-anim-run][data-anim="stagger"]>*{animation:pnx-a-up var(--pnx-anim-duration,520ms) var(--c-ease,ease) both;animation-delay:calc(var(--pnx-i,0)*70ms)}.pnx-static [data-anim="stagger"]>*,.pnx-print [data-anim="stagger"]>*{opacity:1!important;animation:none!important}',
};

const KEYFRAME_FOR: Readonly<Record<string, string>> = {
  'slide-right': 'slide-right',
  'slide-up': 'slide-up',
  pop: 'pop',
  marquee: 'marquee',
  'draw-svg': 'draw',
};

/** CSS of the presets that appear in the deck, in a stable order. */
export function presetCss(used: ReadonlySet<string>): string {
  const out: string[] = [];
  for (const name of Object.keys(RULES).sort()) {
    if (!used.has(name)) continue;
    const frames = KEYFRAME_FOR[name];
    const preset = frames === undefined ? undefined : KEYFRAME_PRESETS[frames];
    if (frames !== undefined && preset !== undefined)
      out.push(`@keyframes pnx-a-${frames}{${preset.keyframes}}`);
    out.push(RULES[name] ?? '');
  }
  return out.join('\n');
}
