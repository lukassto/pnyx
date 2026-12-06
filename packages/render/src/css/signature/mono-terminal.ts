// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Signature of mono-terminal: a `$` prompt before titles, a blinking caret and a 4% scanline. */
export const MONO_TERMINAL_CSS = `
[data-theme="mono-terminal"] .pnx-slide::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,color-mix(in srgb,var(--pnx-paper) 4%,transparent) 0 2px,transparent 2px 4px);pointer-events:none;z-index:3}
[data-theme="mono-terminal"] .pnx-slide::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 80% 70% at 50% 40%,transparent 55%,color-mix(in srgb,var(--pnx-shade) 45%,transparent));pointer-events:none;z-index:3}
[data-theme="mono-terminal"] :is(.pnx-hero,.pnx-heading)::before{content:"$ ";color:var(--pnx-accent);font-weight:500}
[data-theme="mono-terminal"] .pnx-hero::after{content:"";display:inline-block;width:.5em;height:.09em;margin-left:.12em;background:var(--pnx-accent);animation:pnx-caret 1.1s steps(1) infinite}
@keyframes pnx-caret{50%{opacity:0}}
[data-theme="mono-terminal"] .pnx-hero{font-weight:700;letter-spacing:-.02em}
[data-theme="mono-terminal"] .pnx-kicker::before{content:"// ";letter-spacing:0}
[data-theme="mono-terminal"] .pnx-kicker{text-transform:none;letter-spacing:.04em}
[data-theme="mono-terminal"] .pnx-head{border-bottom:var(--pnx-hair,1px) dashed var(--pnx-line)}
[data-theme="mono-terminal"] :is(.pnx-card,.pnx-side,.pnx-step,.pnx-link,.pnx-code-panel){background:transparent;border:var(--pnx-hair,1px) solid color-mix(in oklab,var(--pnx-accent) 22%,transparent);box-shadow:0 0 0 var(--pnx-hair,1px) var(--pnx-shade) inset,0 0 24px -12px color-mix(in srgb,var(--pnx-accent) 40%,transparent)}
[data-theme="mono-terminal"] .pnx-data-table{background:transparent}
[data-theme="mono-terminal"] .pnx-card-title::before,[data-theme="mono-terminal"] .pnx-step-title::before,[data-theme="mono-terminal"] .pnx-event-title::before{content:"> ";color:var(--pnx-accent)}
/* The frame makes no stacking context here, so the QR card can sit above the scanlines and stay readable to a scanner. */
[data-theme="mono-terminal"] .pnx-frame{z-index:auto}
[data-theme="mono-terminal"] .pnx-qr-card{position:relative;z-index:4}
[data-theme="mono-terminal"] .pnx-qmark{font-family:var(--pnx-font-mono)}
[data-theme="mono-terminal"] .pnx-statement-text::before{content:"> ";color:var(--pnx-accent)}
`;
