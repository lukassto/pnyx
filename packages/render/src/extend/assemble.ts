// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { scopeCss, trustRank, warningIssue } from '@pnyx/core';
import type { Issue, TrustLevel } from '@pnyx/core';
import { animationCss } from '../css/animations';
import type { AnimationPreset } from '../css/animations';
import { createIconRegistry } from '../icons/registry';
import type { IconRegistry } from '../icons/registry';
import { iconPackFromSvg } from '../icons/pack';
import type { Layout } from '../layouts/registry';
import { createTemplateLayout } from './template-layout';
import type { ExtensionFiles, ThemePack } from './types';

/** What the extension files add to a render, within the trust level. */
export interface Assembled {
  readonly project: readonly Layout[];
  readonly theme: readonly Layout[];
  readonly icons: IconRegistry | undefined;
  /** Scoped author CSS and extra animation keyframes. */
  readonly css: string;
  /** Local JavaScript, only when the level is `custom`. */
  readonly scripts: readonly string[];
  readonly issues: readonly Issue[];
  /** What the deck data records about the extensions. */
  readonly record: {
    readonly cssBytes: number;
    readonly cssRules: number;
    readonly layouts: number;
    readonly scripts: number;
  };
}

const ignored = (file: string, level: TrustLevel, needed: string): Issue =>
  warningIssue('E_TRUST_FILE_IGNORED', { file, level, needed });

function layers(
  files: ExtensionFiles | undefined,
  components: Readonly<Record<string, string>>,
  issues: Issue[],
): Layout[] {
  const out: Layout[] = [];
  for (const source of files?.layouts ?? []) {
    const made = createTemplateLayout(source, components);
    issues.push(...made.issues);
    if (made.layout !== undefined) out.push(made.layout);
  }
  return out;
}

/** Scopes the author CSS of the theme and the deck to the stage and reports what it dropped. */
function scopedAuthorCss(
  pack: ThemePack | undefined,
  project: ExtensionFiles | undefined,
  issues: Issue[],
): { parts: string[]; bytes: number; rules: number } {
  const out = { parts: [] as string[], bytes: 0, rules: 0 };
  for (const [label, files] of [
    ['theme', pack],
    ['deck', project],
  ] as const) {
    if (files?.css === undefined) continue;
    const scoped = scopeCss(files.css, { scope: '.pnx-stage', keyframePrefix: `pnx-k-${label}-` });
    for (const p of scoped.problems)
      issues.push(warningIssue(p.code, { detail: p.detail }, { path: `${label} css` }));
    out.parts.push(scoped.css);
    out.bytes += scoped.bytes;
    out.rules += scoped.rules;
  }
  return out;
}

/** A registry of the SVG icon packs the theme and the deck bring, or undefined when none has an icon. */
function iconRegistryOf(
  sources: readonly (Readonly<Record<string, string>> | undefined)[],
  issues: Issue[],
): IconRegistry | undefined {
  const packs = sources.map((files) => {
    const made = iconPackFromSvg(files ?? {});
    issues.push(...made.issues);
    return made.icons;
  });
  return packs.some((p) => Object.keys(p).length > 0) ? createIconRegistry(...packs) : undefined;
}

/** The local scripts that may run at this level. Ignored or running scripts are reported. */
function runnableScripts(
  project: ExtensionFiles | undefined,
  level: TrustLevel,
  issues: Issue[],
): string[] {
  const scripts = Object.values(project?.scripts ?? {});
  const allowed = trustRank(level) >= trustRank('custom');
  if (scripts.length > 0 && !allowed) issues.push(ignored('custom scripts', level, 'custom'));
  const run = allowed ? scripts : [];
  if (run.length > 0) issues.push(warningIssue('E_TRUST_CUSTOM_CODE', { count: run.length }));
  return run;
}

/**
 * Decides what a deck may use at its trust level. Icons, animation presets and tokens are always
 * allowed. Layout templates, components and `custom.css` need `extended`, local scripts need
 * `custom`. Files above the level are ignored with a warning that names the level to ask for.
 */
export function assembleExtensions(
  level: TrustLevel,
  project: ExtensionFiles | undefined,
  pack: ThemePack | undefined,
): Assembled {
  const issues: Issue[] = [];
  const templates = [pack, project].some(
    (s) => (s?.layouts?.length ?? 0) > 0 || s?.css !== undefined || s?.components !== undefined,
  );
  const blocked = templates && trustRank(level) < trustRank('extended');
  if (blocked) issues.push(ignored('layouts, components and custom.css', level, 'extended'));
  const components = { ...pack?.components, ...project?.components };
  const themeLayouts = blocked ? [] : layers(pack, components, issues);
  const projectLayouts = blocked ? [] : layers(project, components, issues);
  const css = blocked ? { parts: [], bytes: 0, rules: 0 } : scopedAuthorCss(pack, project, issues);
  const run = runnableScripts(project, level, issues);
  const icons = iconRegistryOf([pack?.icons, project?.icons], issues);
  const animations: Record<string, AnimationPreset> = {
    ...pack?.animations,
    ...project?.animations,
  };
  return {
    project: projectLayouts,
    theme: themeLayouts,
    icons,
    css: [...css.parts, animationCss(animations)].filter((p) => p !== '').join('\n'),
    scripts: run,
    issues,
    record: {
      cssBytes: css.bytes,
      cssRules: css.rules,
      layouts: projectLayouts.length + themeLayouts.length,
      scripts: run.length,
    },
  };
}
