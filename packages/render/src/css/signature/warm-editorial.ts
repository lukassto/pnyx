// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .14 0 0 0 0 .1 0 0 0 0 .07 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Signature of warm-editorial: serif numerals, thin ink rules and a 3% paper grain. */
export const WARM_EDITORIAL_CSS = `
[data-theme="warm-editorial"] .pnx-slide::after{content:"";position:absolute;inset:0;background-image:${GRAIN};opacity:.1;mix-blend-mode:multiply;pointer-events:none;z-index:3}
[data-theme="warm-editorial"] .pnx-hero,[data-theme="warm-editorial"] .pnx-heading,[data-theme="warm-editorial"] .pnx-statement-text{font-weight:600;letter-spacing:-.02em}
[data-theme="warm-editorial"] .pnx-hero{line-height:1.04}
/* Source Serif 4 has a taller em box than the sans themes. At 1.08 its first line starts above the 80 px safe area. */
[data-theme="warm-editorial"] .pnx-heading{line-height:1.14}
[data-theme="warm-editorial"] :is(.pnx-step-num,.pnx-no,.pnx-when,.pnx-value){font-family:var(--pnx-font-heading);font-weight:600;letter-spacing:0;text-transform:none}
[data-theme="warm-editorial"] .pnx-step-num{font-size:40px;line-height:1.1;color:var(--pnx-accent);background:transparent;box-shadow:inset 0 0 0 2px var(--pnx-accent)}
[data-theme="warm-editorial"] .pnx-no{font-size:44px}
[data-theme="warm-editorial"] .pnx-when{font-size:36px;font-style:italic}
[data-theme="warm-editorial"] .pnx-head{border-bottom:var(--pnx-hair,1px) solid var(--pnx-ink);padding-bottom:24px}
[data-theme="warm-editorial"] .pnx-kicker{letter-spacing:.24em}
[data-theme="warm-editorial"] :is(.pnx-card,.pnx-side,.pnx-step,.pnx-link,.pnx-code-panel){background:transparent;border:0;border-top:2px solid var(--pnx-ink);border-radius:0;padding-left:0;padding-right:8px}
[data-theme="warm-editorial"] .pnx-link{border-left:0}
[data-theme="warm-editorial"] .pnx-data-table{background:transparent;border-radius:0;border-left:0;border-right:0}
[data-theme="warm-editorial"] .pnx-step::after{display:none!important}
[data-theme="warm-editorial"] .pnx-quote-text{font-style:italic;font-weight:500}
[data-theme="warm-editorial"] .pnx-qr-card{border:var(--pnx-bd)}
`;
