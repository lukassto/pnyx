// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../../config/defaults';

const C = CLI_DEFAULTS.clicker;
const K = C.colour;

/**
 * The page is a column. The toast sits in the flow, so it pushes the notes down instead of covering them.
 * Every colour is a custom property declared once on the root, so no rule names one.
 */
export const CLICKER_CSS = `:root{--pnx-clicker-ground:${K.ground};--pnx-clicker-ink:${K.ink};--pnx-clicker-good:${K.good};--pnx-clicker-bad:${K.bad};--pnx-clicker-muted:${K.muted};--pnx-clicker-pace-on:${K.pace.on};--pnx-clicker-pace-behind:${K.pace.behind};--pnx-clicker-pace-ahead:${K.pace.ahead};--pnx-clicker-soft:${K.soft};--pnx-clicker-button:${K.button};--pnx-clicker-primary:${K.primary};--pnx-clicker-focus:${K.focus}}*{box-sizing:border-box}body{margin:0;font:18px system-ui,sans-serif;display:flex;flex-direction:column;height:100dvh;padding-bottom:env(safe-area-inset-bottom);background:var(--pnx-clicker-ground);color:var(--pnx-clicker-ink);touch-action:manipulation}header{padding:12px 16px;display:flex;justify-content:space-between;gap:12px;font-variant-numeric:tabular-nums}h1{margin:0;font-size:1rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#toast{margin:0 16px 8px;padding:10px 14px;border-radius:10px;background:var(--pnx-clicker-good);text-align:center;font-size:.9rem}#toast.bad{background:var(--pnx-clicker-bad)}#toast:empty{display:none}#info{display:flex;justify-content:space-between;gap:12px;padding:0 16px 8px;font-size:.95rem;color:var(--pnx-clicker-muted)}#next-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#pace{white-space:nowrap;font-weight:600;font-variant-numeric:tabular-nums}#pace.on{color:var(--pnx-clicker-pace-on)}#pace.behind{color:var(--pnx-clicker-pace-behind)}#pace.ahead{color:var(--pnx-clicker-pace-ahead)}#notes{flex:1;min-height:0;margin:0 16px;padding:12px 0;overflow:auto;line-height:1.45;white-space:pre-wrap;color:var(--pnx-clicker-soft)}#bar{display:grid;grid-template-columns:1fr 2fr;gap:12px;padding:12px 16px}button{font:inherit;font-weight:600;min-height:${C.minTargetPx}px;border:0;border-radius:16px;color:inherit;background:var(--pnx-clicker-button)}#next{background:var(--pnx-clicker-primary);min-height:${C.nextHeightPx}px;font-size:1.4rem}#black{margin:0 16px 12px;min-height:${C.minTargetPx}px}#black.on{background:var(--pnx-clicker-ink);color:var(--pnx-clicker-ground)}button:focus-visible{outline:3px solid var(--pnx-clicker-focus);outline-offset:2px}`;
