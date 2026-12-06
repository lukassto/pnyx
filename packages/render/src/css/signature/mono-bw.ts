// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Signature of mono-bw: giant tight type, 2px rules and square, outlined blocks. */
export const MONO_BW_CSS = `
/* Tight tracking is the look, but below -.03em the word spaces of Inter vanish ("Thankyou"). word-spacing gives them back. */
[data-theme="mono-bw"] :is(.pnx-hero,.pnx-heading,.pnx-statement-text){word-spacing:.08em}
[data-theme="mono-bw"] .pnx-hero{font-weight:900;letter-spacing:-.025em;line-height:.96;text-transform:none}
[data-theme="mono-bw"] .pnx-heading{font-weight:900;letter-spacing:-.015em}
[data-theme="mono-bw"] .pnx-statement-text{font-weight:900;letter-spacing:-.025em;line-height:1}
[data-theme="mono-bw"] .pnx-hero em,[data-theme="mono-bw"] .pnx-statement-text em,[data-theme="mono-bw"] .pnx-heading em{text-decoration:underline;text-decoration-thickness:.07em;text-underline-offset:.1em;color:inherit}
[data-theme="mono-bw"] .pnx-head{border-bottom:2px solid var(--pnx-ink)}
[data-theme="mono-bw"] .pnx-kicker{display:inline-block;padding:8px 20px;background:var(--pnx-ink);color:var(--pnx-bg);letter-spacing:.16em}
[data-theme="mono-bw"] :is(.pnx-card,.pnx-side,.pnx-step,.pnx-link,.pnx-code-panel){background:transparent;border:2px solid var(--pnx-ink)}
[data-theme="mono-bw"] .pnx-data-table{background:transparent;border:2px solid var(--pnx-ink)}
[data-theme="mono-bw"] .pnx-table th{background:var(--pnx-ink);color:var(--pnx-bg);border-bottom:0}
[data-theme="mono-bw"] .pnx-table .pnx-col-hl{background:var(--pnx-surface)}
[data-theme="mono-bw"] .pnx-table th.pnx-col-hl{box-shadow:none;background:var(--pnx-ink);color:var(--pnx-bg)!important}
[data-theme="mono-bw"] .pnx-value{font-size:calc(var(--pnx-fs-number)*1.3);font-weight:900;letter-spacing:-.04em}
/* The 360 px value reaches 50 px above its line box. With the default gap it touches the white kicker block and the contrast probe reads white on white. */
[data-theme="mono-bw"] .pnx-stat .pnx-kicker{margin-bottom:64px}
[data-theme="mono-bw"] .pnx-icon-chip{border-radius:0}
[data-theme="mono-bw"] .pnx-cards .pnx-card::before{display:none}
[data-theme="mono-bw"] .pnx-compare .pnx-side-title{border-bottom-color:var(--pnx-ink)}
[data-theme="mono-bw"] .pnx-compare li::before{border-radius:0}
[data-theme="mono-bw"] .pnx-rule{height:12px!important;width:200px!important;border-radius:0!important}
[data-theme="mono-bw"] .pnx-timeline .pnx-track::before{height:2px;background:var(--pnx-ink)}
[data-theme="mono-bw"] .pnx-ln[data-hl]{background:var(--pnx-surface)}
[data-theme="mono-bw"] .pnx-qr-card{border-radius:0}
`;
