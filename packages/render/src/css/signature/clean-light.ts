// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Signature of clean-light: an accent bar on the left edge and soft, layered shadows. */
export const CLEAN_LIGHT_CSS = `
[data-theme="clean-light"] .pnx-slide::before{content:"";position:absolute;left:0;top:0;bottom:0;width:16px;background:linear-gradient(180deg,var(--pnx-accent),var(--pnx-accent-alt));z-index:2}
[data-theme="clean-light"] :is(.pnx-card,.pnx-side,.pnx-step,.pnx-link,.pnx-code-panel,.pnx-data-table){background:var(--pnx-bg);border-color:var(--pnx-line);box-shadow:0 1px 2px color-mix(in srgb,var(--pnx-shade-cool) 6%,transparent),0 14px 36px -14px color-mix(in srgb,var(--pnx-shade-cool) 16%,transparent)}
[data-theme="clean-light"][data-scheme="alt"] :is(.pnx-card,.pnx-side,.pnx-step,.pnx-link,.pnx-code-panel,.pnx-data-table){background:var(--pnx-surface);box-shadow:0 14px 36px -14px color-mix(in srgb,var(--pnx-shade) 50%,transparent)}
[data-theme="clean-light"] .pnx-table th{background:var(--pnx-surface)}
[data-theme="clean-light"] .pnx-head{border-bottom:var(--pnx-bd)}
[data-theme="clean-light"] .pnx-qr-card{box-shadow:0 1px 2px color-mix(in srgb,var(--pnx-shade-cool) 8%,transparent),0 24px 60px -20px color-mix(in srgb,var(--pnx-shade-cool) 30%,transparent);border:var(--pnx-bd)}
`;
