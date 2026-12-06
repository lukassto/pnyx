// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Signature of bold-gradient: a conic gradient that turns once a minute and glass cards. */
export const BOLD_GRADIENT_CSS = `
@property --pnx-angle{syntax:"<angle>";inherits:false;initial-value:0deg}
@keyframes pnx-spin{to{--pnx-angle:360deg}}
[data-theme="bold-gradient"] .pnx-slide{background:var(--pnx-bg)}
[data-theme="bold-gradient"] .pnx-slide::before{content:"";position:absolute;inset:-25%;background:conic-gradient(from var(--pnx-angle) at 68% 34%,color-mix(in srgb,var(--pnx-accent) 50%,transparent),color-mix(in srgb,var(--pnx-accent-alt) 55%,transparent) 22%,transparent 42%,color-mix(in srgb,var(--pnx-accent-alt) 30%,transparent) 62%,color-mix(in srgb,var(--pnx-accent) 50%,transparent));opacity:.55;animation:pnx-spin 60s linear infinite;-webkit-mask-image:radial-gradient(ellipse 60% 60% at 68% 34%,transparent 6%,var(--pnx-paper-ink) 30%,transparent 78%);mask-image:radial-gradient(ellipse 60% 60% at 68% 34%,transparent 6%,var(--pnx-paper-ink) 30%,transparent 78%);pointer-events:none}
[data-theme="bold-gradient"] .pnx-slide::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 50% 45% at 0% 100%,color-mix(in srgb,var(--pnx-accent-alt) 25%,transparent),transparent 70%);pointer-events:none}
[data-theme="bold-gradient"] :is(.pnx-card,.pnx-side,.pnx-step,.pnx-link,.pnx-code-panel,.pnx-data-table){background:color-mix(in srgb,var(--pnx-surface) 62%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:var(--pnx-hair,1px) solid color-mix(in srgb,var(--pnx-paper) 16%,transparent);box-shadow:0 24px 60px -30px color-mix(in srgb,var(--pnx-shade) 70%,transparent)}
[data-theme="bold-gradient"] .pnx-hero em,[data-theme="bold-gradient"] .pnx-value{background:linear-gradient(100deg,var(--pnx-accent),var(--pnx-accent-alt));-webkit-background-clip:text;background-clip:text;color:transparent}
[data-theme="bold-gradient"] .pnx-hero{font-weight:700;letter-spacing:-.03em}
[data-theme="bold-gradient"] .pnx-kicker{display:inline-block;padding:10px 24px;border-radius:999px;background:color-mix(in srgb,var(--pnx-accent) 16%,transparent);border:var(--pnx-hair,1px) solid color-mix(in srgb,var(--pnx-accent) 40%,transparent)}
[data-theme="bold-gradient"] .pnx-step-num{background:linear-gradient(100deg,var(--pnx-accent),var(--pnx-accent-alt));-webkit-background-clip:text;background-clip:text;color:transparent}
`;
