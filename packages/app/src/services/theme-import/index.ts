// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok, serializePnyxFile } from '@pnyx/core';
import type { Theme } from '@pnyx/core';
import { APP_DEFAULTS } from '../../config/defaults';
import { asProblems, failWith } from '../../errors';
import type { Res } from '../../errors';
import { importUi } from '../../messages/theme-import';
import { join } from '../../paths';
import type { ServiceDeps } from '../../ports';
import { assembleFonts, assembleMotion, assembleRadius, assembleSpacing } from './assemble';
import { planLayers } from './layers';
import {
  backgroundsOf,
  colorsBySelector,
  colorsByVariable,
  ROOT,
  salientColors,
  skippedValues,
  STAGE,
  weakAccentOf,
} from './look-colors';
import type { Backgrounds, ColorHit, Hits } from './look-colors';
import { readFonts } from './look-fonts';
import { readMotion } from './look-motion';
import { readShape } from './look-shape';
import { buildPalette } from './palette';
import { createReporter } from './report';
import type { Ignored, ReportItem, Reporter } from './report';
import { reportLines } from './report-lines';
import { buildSheet } from './sheet';
import { readSource } from './source';
import type { Source } from './source';
import type { OutFile } from './assets';
import { IMPORT_LIMITS } from './limits';

const OPAQUE = 0.99;

/** What `theme import` is asked to do. */
export interface ThemeImportInput {
  /** The HTML page to read, relative to the project. */
  readonly file: string;
  /** Folder of the theme pack. Default: `themes/<name>`. */
  readonly out: string | undefined;
  readonly name: string | undefined;
  readonly dryRun: boolean;
  readonly force: boolean;
}

export interface ThemeImportResult {
  readonly name: string;
  readonly dir: string;
  readonly file: string;
  readonly dryRun: boolean;
  readonly mode: 'light' | 'dark';
  readonly theme: Theme;
  /** Files of the pack with their paths in the project and their sizes. */
  readonly files: readonly { path: string; bytes: number }[];
  readonly report: {
    readonly items: readonly ReportItem[];
    readonly ignored: Ignored;
    readonly counts: { taken: number; approximated: number; unmapped: number };
  };
  /** The report as printed lines, with a summary line first. */
  readonly lines: readonly string[];
}

/** A slug from a file name: lowercase letters, digits and hyphens, starting with a letter. */
export function slugOf(file: string): string {
  const base = (file.split('/').pop() ?? '').replace(/\.[^.]*$/, '');
  const slug = trimHyphens(
    trimHyphens(base.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 40),
  );
  return /^[a-z]/.test(slug) ? slug : trimHyphens(`theme-${slug}`);
}

/** Removes hyphens at both ends without a pattern that can backtrack. */
function trimHyphens(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && text[start] === '-') start += 1;
  while (end > start && text[end - 1] === '-') end -= 1;
  return text.slice(start, end);
}

/** The background that counts: the stage's own, else the page's. */
function pageBackground(sheet: Parameters<typeof backgroundsOf>[0]): Backgrounds {
  const stage = backgroundsOf(sheet, STAGE);
  const root = backgroundsOf(sheet, ROOT);
  const solid = stage.solid ?? root.solid;
  // CSS lists the top layer first. Layers of a theme are drawn in list order, so reverse them.
  const gradients = (stage.gradients.length > 0 ? stage.gradients : root.gradients).toReversed();
  return {
    ...(solid === undefined ? {} : { solid }),
    gradients,
    urls: stage.urls.length > 0 ? stage.urls : root.urls,
  };
}

/** The base colour: a plain background, else the first stop of the lowest gradient that is opaque. */
function baseColor(bg: Backgrounds): ColorHit | undefined {
  if (bg.solid !== undefined) return { color: bg.solid.value, from: bg.solid.from };
  const found =
    bg.gradients.find((g) => (g.value.stops[0]?.color.a ?? 0) >= OPAQUE) ?? bg.gradients[0];
  const stop = found?.value.stops[0];
  return found === undefined || stop === undefined
    ? undefined
    : { color: { ...stop.color, a: 1 }, from: found.from };
}

/** Everything the page says, read once and ready to be put into a theme. */
interface Look {
  readonly sheet: ReturnType<typeof buildSheet>;
  readonly bg: Backgrounds;
  readonly vars: Hits;
  readonly rules: Hits;
  readonly fonts: ReturnType<typeof readFonts>;
}

function readLook(css: Source['css']): Look {
  const sheet = buildSheet(css.rules);
  return {
    sheet,
    bg: pageBackground(sheet),
    vars: colorsByVariable(sheet),
    rules: colorsBySelector(sheet),
    fonts: readFonts(sheet),
  };
}

/** Notes on what the colour pass had to skip. */
function noteSkipped(look: Look, source: Source, report: Reporter): void {
  const skipped = skippedValues(look.sheet);
  if (skipped.unsupported > 0)
    report.add('unmapped', 'colors', 'colorUnsupported', { count: skipped.unsupported });
  if (skipped.unresolved > 0)
    report.add('unmapped', 'colors', 'varsUnresolved', { count: skipped.unresolved });
  if (source.css.truncated)
    report.add('unmapped', 'css', 'cssTruncated', { max: IMPORT_LIMITS.maxRules });
  report.add('unmapped', 'scale', 'scale');
}

/** The theme of a page, with the files it needs, and the notes of every decision in `report`. */
async function composeTheme(
  deps: Pick<ServiceDeps, 'fs'>,
  name: string,
  source: Source,
  look: Look,
  report: Reporter,
): Promise<{ theme: Theme; files: OutFile[] }> {
  const background = baseColor(look.bg);
  const palette = buildPalette(
    {
      vars: look.vars,
      rules: look.rules,
      background,
      backgroundIsGradient: look.bg.solid === undefined,
      salient: salientColors(look.sheet),
      weakAccent: weakAccentOf(look.sheet),
    },
    report,
  );
  report.add('approximated', 'mode', 'mode', { mode: palette.mode });
  noteSkipped(look, source, report);
  const shape = readShape(look.sheet);
  const plan = await planLayers(deps.fs, look.sheet, source, look.bg, report);
  const spacing = assembleSpacing(shape, palette.fallbackTheme, report);
  const motion = assembleMotion(readMotion(look.sheet, source.css.keyframes), report);
  const theme: Theme = {
    name,
    label: name,
    mode: palette.mode,
    aspect: '16:9',
    colors: palette.colors,
    ...assembleFonts(look.fonts, report),
    scale: { title: 1, body: 1 },
    radius: assembleRadius(shape, palette.fallbackTheme, report),
    ...(spacing === undefined ? {} : { spacing }),
    ...(plan.brand === undefined ? {} : { brand: plan.brand }),
    ...(plan.layers.length === 0 ? {} : { layers: plan.layers }),
    ...(motion === undefined ? {} : { motion }),
  };
  return { theme, files: plan.files };
}

/** Whether the page gave anything to build a theme from. */
const hasLook = (look: Look): boolean =>
  baseColor(look.bg) !== undefined ||
  Object.keys(look.vars).length + Object.keys(look.rules).length + Object.keys(look.fonts).length >
    0;

/**
 * Reads an HTML page statically and writes a theme pack that looks like it. Scripts, event
 * handlers, remote addresses and `@import` are counted and never used. Everything that reaches the
 * theme passes the theme schema, so hostile CSS can at worst give a value that is left out.
 */
export async function themeImport(
  deps: Pick<ServiceDeps, 'fs'>,
  input: ThemeImportInput,
): Promise<Res<ThemeImportResult>> {
  const name = input.name ?? slugOf(input.file);
  if (!APP_DEFAULTS.name.test(name)) return failWith('E_CLI_NAME_INVALID', { name });
  const report = createReporter();
  const read = await readSource(deps.fs, input.file, report);
  if (!read.ok) return read;
  const source = read.value;
  const look = readLook(source.css);
  if (!hasLook(look)) return failWith('E_THEME_IMPORT_EMPTY', { path: input.file });
  const { theme, files: assets } = await composeTheme(deps, name, source, look, report);
  const text = serializePnyxFile('theme', theme);
  if (!text.ok) return fail(asProblems(text.error));
  const dir = input.out ?? join(APP_DEFAULTS.files.themesDir, name);
  const file = join(dir, APP_DEFAULTS.files.theme);
  if (!input.dryRun && !input.force && (await deps.fs.exists(file)))
    return failWith('E_FS_EXISTS', { path: file });
  const pack = [
    { path: file, bytes: new TextEncoder().encode(text.value) },
    ...assets.map((f) => ({ path: join(dir, f.path), bytes: f.bytes })),
  ];
  // The theme file goes last, so a failed write never leaves a theme without its pictures.
  if (!input.dryRun)
    for (const f of [...pack.slice(1), pack[0]])
      if (f !== undefined) {
        const written = await deps.fs.writeBytes(f.path, f.bytes);
        if (!written.ok) return written;
      }
  const count = (status: ReportItem['status']): number =>
    report.items.filter((i) => i.status === status).length;
  const summary = importUi(input.dryRun ? 'dryRun' : 'written', { name, file, count: pack.length });
  return ok({
    name,
    dir,
    file,
    dryRun: input.dryRun,
    mode: theme.mode,
    theme,
    files: pack.map((f) => ({ path: f.path, bytes: f.bytes.length })),
    report: {
      items: report.items,
      ignored: source.ignored,
      counts: {
        taken: count('taken'),
        approximated: count('approximated'),
        unmapped: count('unmapped'),
      },
    },
    lines: [summary, ...reportLines(report.items, source.ignored), '', importUi('next', { dir })],
  });
}
