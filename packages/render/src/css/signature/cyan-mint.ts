// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Signature of cyan-mint: a breathing teal glow and 1px hairlines with a lit top edge. */
export const CYAN_MINT_CSS = `
[data-theme="cyan-mint"] .pnx-slide{background:radial-gradient(ellipse 70% 55% at 88% -10%,color-mix(in srgb,var(--pnx-accent) 17%,transparent),transparent 65%),radial-gradient(ellipse 55% 45% at -8% 105%,color-mix(in srgb,var(--pnx-accent-alt) 12%,transparent),transparent 65%),var(--pnx-bg)}
[data-theme="cyan-mint"] .pnx-slide::before{content:"";position:absolute;inset:-10%;background:radial-gradient(ellipse 40% 35% at 78% 8%,color-mix(in srgb,var(--pnx-accent) 22%,transparent),transparent 70%);opacity:.55;animation:pnx-glow 18s ease-in-out infinite alternate;pointer-events:none}
@keyframes pnx-glow{from{opacity:.35;transform:scale(1)}to{opacity:.8;transform:scale(1.06)}}
[data-theme="cyan-mint"] :is(.pnx-card,.pnx-side,.pnx-step,.pnx-link,.pnx-code-panel){background:linear-gradient(175deg,var(--pnx-surface),var(--pnx-bg-alt));box-shadow:inset 0 var(--pnx-hair,1px) 0 color-mix(in srgb,var(--pnx-accent) 26%,transparent),0 20px 50px -30px color-mix(in srgb,var(--pnx-shade) 80%,transparent)}
[data-theme="cyan-mint"] .pnx-head{border-bottom:var(--pnx-bd)}
[data-theme="cyan-mint"] .pnx-hero em{background:linear-gradient(100deg,var(--pnx-accent),var(--pnx-accent-alt));-webkit-background-clip:text;background-clip:text;color:transparent}
[data-theme="cyan-mint"] .pnx-value,[data-theme="cyan-mint"] .pnx-statement .pnx-statement-text em{background:linear-gradient(100deg,var(--pnx-accent),var(--pnx-accent-alt));-webkit-background-clip:text;background-clip:text;color:transparent}
[data-theme="cyan-mint"] .pnx-kicker::before{content:"";display:inline-block;width:34px;height:2px;background:var(--pnx-accent);margin-right:18px;vertical-align:middle}
`;
