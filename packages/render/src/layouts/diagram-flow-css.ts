// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * Paint of the flowcharts pnyx draws itself. Every colour is a theme token, so a diagram follows
 * the deck theme and its other scheme without a redraw. Edges use the one accent, text the ink.
 */
export const FLOW_CSS = `
.pnx-diagram .fl-group{fill:color-mix(in srgb,var(--pnx-surface) 55%,transparent);stroke:color-mix(in srgb,var(--pnx-ink) 16%,var(--pnx-line));stroke-width:2}
.pnx-diagram .fl-d1{fill:color-mix(in srgb,var(--pnx-ink) 4%,var(--pnx-surface))}
.pnx-diagram .fl-glabel{fill:var(--pnx-muted);font-family:var(--pnx-font-mono);font-weight:600;letter-spacing:.12em}
.pnx-diagram .fl-node{fill:color-mix(in srgb,var(--pnx-ink) 6%,var(--pnx-surface));stroke:color-mix(in srgb,var(--pnx-accent) 40%,var(--pnx-line));stroke-width:2}
.pnx-diagram .fl-node.fl-hub{fill:color-mix(in srgb,var(--pnx-accent) 16%,var(--pnx-surface));stroke:var(--pnx-accent);stroke-width:2.5}
.pnx-diagram .fl-rim{fill:none;stroke:color-mix(in srgb,var(--pnx-accent) 40%,var(--pnx-line));stroke-width:2}
.pnx-diagram .fl-text{fill:var(--pnx-ink);font-weight:550}
.pnx-diagram .fl-edge{fill:none;stroke:color-mix(in srgb,var(--pnx-accent) 80%,var(--pnx-muted));stroke-width:2.75;stroke-linejoin:round;stroke-linecap:round}
.pnx-diagram .fl-edge.fl-dotted{stroke-dasharray:2 9}
.pnx-diagram .fl-edge.fl-thick{stroke-width:5}
.pnx-diagram .fl-head{fill:color-mix(in srgb,var(--pnx-accent) 80%,var(--pnx-muted))}
.pnx-diagram .fl-plate{fill:var(--pnx-bg);stroke:color-mix(in srgb,var(--pnx-ink) 12%,var(--pnx-line));stroke-width:1.5}
.pnx-diagram .fl-elabel{fill:var(--pnx-ink)}`;
