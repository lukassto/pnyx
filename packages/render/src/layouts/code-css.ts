// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CODE_FIT, DEFAULTS } from '@pnyx/core';

/**
 * How much of its own colour a token on a line out of focus keeps; the rest is the comment colour.
 * Both reach the text contrast on the panel, so a dimmed line stays readable and passes the lint,
 * which an opacity fade would not.
 */
export const CODE_FADE = 0.4;
const FADE = `${CODE_FADE * 100}%`;
/** Callout cards out of the current step. */
const CALLOUT_DIM = 0.5;
/**
 * A line in focus: full colour, accent ground, accent bar, accent line number. The line reads the
 * ground and the bar through variables, so one declaration list serves lines and callouts alike.
 */
const ON =
  '--pnx-fade:100%;--pnx-num:var(--pnx-accent);--pnx-lb:var(--pnx-hl);--pnx-lr:var(--pnx-bar);opacity:1';

/** Token kind to its colour role, and extra weight or style. */
const KINDS: readonly (readonly [string, string, string?])[] = [
  ['keyword', 'keyword', 'font-weight:600'],
  ['key', 'key'],
  ['string', 'string'],
  ['number', 'number', 'font-weight:700'],
  ['type', 'type'],
  ['function', 'fn'],
  ['comment', 'comment', 'font-style:italic'],
  ['punctuation', 'punct'],
  ['variable', 'plain'],
];

/** A role colour mixed towards the comment colour by `--pnx-fade`, which dims a line out of focus. */
const faded = (role: string): string =>
  `color-mix(in srgb,var(--pnx-code-${role}) var(--pnx-fade,100%),var(--pnx-code-comment))`;

const tokenCss = (): string =>
  KINDS.map(
    ([kind, role, extra]) =>
      `.pnx-code .tk-${kind}{color:${faded(role)}${extra === undefined ? '' : `;${extra}`}}`,
  ).join('\n');

/**
 * Step highlighting: the wrapper has one marker per later step, and the runtime builds markers like
 * any other `data-build` element. CSS reads the markers with :has(), so no script is needed. Step
 * `g` is current while marker `g - 1` is built and marker `g` is not. Its lines and the callouts
 * that share its lines are in focus, everything else stays dimmed.
 */
const stepCss = (): string => {
  const rules: string[] = [];
  for (let g = 1; g <= DEFAULTS.visuals.maxHighlightSteps; g += 1) {
    const after = g === 1 ? '' : `:has(>i[data-build="${g - 1}"].is-built)`;
    const at = `.pnx-code-wrap[data-steps]${after}:not(:has(>i[data-build="${g}"].is-built))`;
    rules.push(`${at} .pnx-ln[data-g~="${g}"],${at} .pnx-callout[data-g~="${g}"]{${ON}}`);
  }
  return rules.join('\n');
};

/** Layout CSS of the `code` slide. The geometry matches `CODE_FIT` in core: change both together. */
export const CODE_CSS = `
.pnx-code .pnx-head{padding-bottom:20px;margin-bottom:30px}
.pnx-code .pnx-code-wrap{width:100%;display:grid;grid-template-columns:minmax(0,1fr);gap:16px 40px;align-items:start;--pnx-hl:color-mix(in srgb,var(--pnx-accent) 14%,var(--pnx-code-bg));--pnx-bar:inset 5px 0 0 var(--pnx-accent)}
.pnx-code .pnx-code-wrap[data-callouts]{grid-template-columns:minmax(0,${CODE_FIT.widthWithCallouts + 2}px) minmax(0,1fr)}
.pnx-slide.pnx-code .pnx-code-panel{min-width:0;display:flex;flex-direction:column;background:var(--pnx-code-bg);border:var(--pnx-bd);border-radius:var(--pnx-radius-card);overflow:hidden}
.pnx-code .pnx-code-bar{display:flex;align-items:stretch;gap:24px;padding:0 28px;height:44px;border-bottom:var(--pnx-bd);font-family:var(--pnx-font-mono);font-size:22px;color:var(--pnx-muted)}
.pnx-code .pnx-code-file{display:flex;align-items:center;gap:12px;color:var(--pnx-ink);box-shadow:inset 0 -3px 0 var(--pnx-accent)}
.pnx-code .pnx-code-file::before{content:"";width:10px;height:10px;border-radius:2px;background:var(--pnx-accent)}
.pnx-code .pnx-code-lang{display:flex;align-items:center;margin-left:auto;letter-spacing:.08em;text-transform:uppercase}
.pnx-code pre{margin:0;padding:12px 0;font-family:var(--pnx-font-mono);line-height:${CODE_FIT.lineHeight};tab-size:${CODE_FIT.tabWidth};overflow:hidden;font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0}
.pnx-code pre code{display:block;font:inherit;padding:0;border-radius:0;background:none}
.pnx-code .pnx-ln{display:block;padding-right:1em;white-space:pre;min-height:${CODE_FIT.lineHeight}em;color:${faded('plain')};background:var(--pnx-lb,none);box-shadow:var(--pnx-lr,none);transition:color .25s,background-color .25s}
.pnx-code .pnx-ln::before{content:attr(data-n);display:inline-block;width:2.6em;padding-right:1em;text-align:right;color:var(--pnx-num,color-mix(in srgb,var(--pnx-code-punct) 70%,var(--pnx-code-bg)))}
.pnx-code .pnx-code-wrap[data-focus] .pnx-ln,.pnx-code-wrap[data-steps] .pnx-ln{--pnx-fade:${FADE}}
.pnx-code .pnx-code-wrap .pnx-ln[data-hl]{${ON}}
.pnx-code .pnx-hl-mark{position:absolute;width:0;height:0;overflow:hidden}
.pnx-code .pnx-callouts{display:flex;flex-direction:column;gap:16px;min-width:0}
.pnx-code .pnx-callout{padding:19px 26px;background:var(--pnx-surface);border:var(--pnx-bd);border-radius:var(--pnx-radius-card);transition:opacity .25s}
.pnx-code-wrap[data-steps] .pnx-callout{opacity:${CALLOUT_DIM}}
.pnx-code .pnx-callout-head{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 14px;font-family:var(--pnx-font-mono);font-size:24px;line-height:32px}
.pnx-code .pnx-callout-title{font-weight:700;color:var(--pnx-ink)}
.pnx-code .pnx-callout-at{font-size:22px;color:var(--pnx-muted)}
.pnx-code .pnx-callout-text{margin-top:8px;font-size:24px;line-height:32px;color:var(--pnx-muted)}
${stepCss()}
.pnx-print .pnx-code-wrap[data-steps] .pnx-ln,.pnx-print .pnx-code-wrap[data-steps] .pnx-callout{--pnx-fade:100%;opacity:1}
.pnx-print .pnx-code-wrap[data-steps] .pnx-ln[data-g]{${ON.replace(/;/g, '!important;')}!important}
.pnx-code .pnx-caption{grid-column:1/-1;margin-top:8px;font-size:26px;color:var(--pnx-muted)}
${tokenCss()}`;
