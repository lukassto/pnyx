// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.1'/></svg>\")";

/** Slide background presets. They only use theme colours, so every theme gets a matching look. */
const PRESETS: Readonly<Record<string, string>> = {
  aurora:
    'radial-gradient(60% 80% at 15% 20%,color-mix(in srgb,var(--pnx-accent) 38%,transparent),transparent 70%),radial-gradient(55% 70% at 85% 80%,color-mix(in srgb,var(--pnx-accent-alt) 34%,transparent),transparent 70%),var(--pnx-bg)',
  dusk: 'linear-gradient(160deg,var(--pnx-bg),color-mix(in srgb,var(--pnx-accent) 30%,var(--pnx-bg)))',
  ocean:
    'linear-gradient(180deg,var(--pnx-bg),color-mix(in srgb,var(--pnx-accent-alt) 32%,var(--pnx-bg)))',
  ember:
    'radial-gradient(90% 70% at 50% 110%,color-mix(in srgb,var(--pnx-accent) 45%,transparent),transparent 70%),var(--pnx-bg)',
  mono: 'linear-gradient(135deg,var(--pnx-bg),var(--pnx-bg-alt))',
  mesh: 'radial-gradient(40% 50% at 20% 25%,color-mix(in srgb,var(--pnx-accent) 30%,transparent),transparent 70%),radial-gradient(40% 50% at 80% 30%,color-mix(in srgb,var(--pnx-accent-alt) 28%,transparent),transparent 70%),radial-gradient(45% 55% at 55% 90%,color-mix(in srgb,var(--pnx-accent) 22%,transparent),transparent 70%),var(--pnx-bg)',
  noise: `${NOISE},var(--pnx-bg)`,
  grid: 'linear-gradient(var(--pnx-line) 1px,transparent 1px) 0 0/64px 64px,linear-gradient(90deg,var(--pnx-line) 1px,transparent 1px) 0 0/64px 64px,var(--pnx-bg)',
};

/** Base rule plus the rules of the presets in use. */
export function backgroundCss(used: ReadonlySet<string>): string {
  const names = Object.keys(PRESETS).filter((name) => used.has(name));
  if (used.size === 0) return '';
  return [
    '.pnx-bg{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}',
    '.pnx-bg-media{width:100%;height:100%;object-fit:cover}',
    ...names.map((name) => `.pnx-bg[data-preset="${name}"]{background:${PRESETS[name] ?? ''}}`),
  ].join('\n');
}
