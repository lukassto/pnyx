// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, instantiateTemplate, ok, serializeDeck, serializePnyxFile } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { stringify } from 'yaml';
import { BUILTIN_THEMES } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';
import { asProblems, failWith, problem } from '../errors';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { agentsHandoffSection, agentsMarkdown } from '../templates/agents-md';
import { DEFAULT_TEMPLATE } from '../templates/builtin';
import { isBuiltinTheme } from './theme-load';
import { textBytes } from './fs-util';
import type { FileEntry } from './fs-util';
import { findTemplate } from './template-store';

export interface InitInput {
  /** Target folder, relative to the project root. */
  readonly dir: string;
  readonly template?: string | undefined;
  readonly theme?: string | undefined;
  readonly title?: string | undefined;
  /** Copy the built-in theme to theme.pnyx and use it. */
  readonly eject: boolean;
  readonly force: boolean;
  readonly templatesDir: string;
  /** What the person typed at the start: `request` (what it is about) and `look` (a look wish). */
  readonly brief?:
    { readonly request?: string | undefined; readonly look?: string | undefined } | undefined;
  /** BCP 47 language tag of the talk. Without it the template decides. */
  readonly lang?: string | undefined;
}

export interface InitOutput {
  readonly dir: string;
  readonly template: string;
  readonly files: readonly FileEntry[];
}

const CONFIG_HEAD = `# yaml-language-server: $schema=node_modules/@pnyx/cli/pnyx.config.schema.json
`;

type Source = Extract<Awaited<ReturnType<typeof findTemplate>>, { ok: true }>['value'];
interface Target {
  readonly path: string;
  readonly text: string;
}

/** The deck of the template with the title, language and brief of the person laid over it. */
function fillDeck(source: Source, input: InitInput): Res<Deck> {
  const values: Record<string, string> = {};
  // A saved template need not declare a title variable. The title is then set on the finished deck.
  const declaresTitle = source.template.variables.some((v) => v.key === 'title');
  if (input.title !== undefined && declaresTitle) values.title = input.title;
  const filled = instantiateTemplate(source.template, source.deck, values);
  if (!filled.ok) return fail(asProblems(filled.error));
  const deck = filled.value.deck;
  if (input.theme !== undefined && !isBuiltinTheme(input.theme))
    return failWith('E_CLI_THEME_NOT_FOUND', { name: input.theme });
  if (input.title !== undefined && !declaresTitle) deck.meta.title = input.title;
  applyAnswers(deck.meta, input);
  return ok(deck);
}

/** Picks the theme. Ejecting a built-in theme also writes it as `theme.pnyx` and points the deck at that file. */
function themeTargets(
  deck: Deck,
  input: InitInput,
  templateTheme: string | undefined,
): Res<Target[]> {
  const f = APP_DEFAULTS.files;
  const themeName = input.theme ?? deck.meta.theme ?? templateTheme;
  if (input.eject && themeName !== undefined && isBuiltinTheme(themeName)) {
    const themeText = serializePnyxFile('theme', BUILTIN_THEMES[themeName]);
    if (!themeText.ok) return fail(asProblems(themeText.error));
    deck.meta.theme = f.theme;
    return ok([{ path: f.theme, text: themeText.value }]);
  }
  if (themeName !== undefined) deck.meta.theme = themeName;
  return ok([]);
}

const projectTargets = (deck: Deck): Target[] => {
  const f = APP_DEFAULTS.files;
  return [
    { path: f.deck, text: serializeDeck(deck) },
    { path: f.config, text: `${CONFIG_HEAD}${stringify({ deck: f.deck, output: f.outputDir })}` },
    { path: f.agents, text: agentsMarkdown(deck.meta.title) + agentsHandoffSection() },
    {
      path: f.gitignore,
      text: `${f.outputDir}/\n${f.shotsDir}/\n${f.session.split('/')[0]}/\n*${f.marksSuffix}\nnode_modules/\n`,
    },
    { path: join(f.assetsDir, '.gitkeep'), text: '' },
  ];
};

/** Writes the targets. Without `force` an existing file stops everything before anything is written. */
async function writeTargets(
  deps: ServiceDeps,
  input: InitInput,
  targets: readonly Target[],
): Promise<Res<FileEntry[]>> {
  if (!input.force) {
    const clashes: Problem[] = [];
    for (const t of targets)
      if (await deps.fs.exists(join(input.dir, t.path)))
        clashes.push(problem('E_FS_EXISTS', { path: join(input.dir, t.path) }));
    if (clashes.length > 0) return fail(clashes);
  }
  const files: FileEntry[] = [];
  for (const t of targets) {
    const path = join(input.dir, t.path);
    const written = await deps.fs.writeText(path, t.text);
    if (!written.ok) return written;
    files.push({ path, bytes: textBytes(t.text) });
    deps.log.step(`create ${path}`);
  }
  return ok(files);
}

/** Scaffolds a deck project: deck, config, agent instructions, assets folder and .gitignore. */
export async function initService(deps: ServiceDeps, input: InitInput): Promise<Res<InitOutput>> {
  const name = input.template ?? DEFAULT_TEMPLATE;
  const found = await findTemplate(deps, input.templatesDir, name);
  if (!found.ok) return found;
  const source = found.value;
  const filled = fillDeck(source, input);
  if (!filled.ok) return filled;
  const deck = filled.value;
  const theme = themeTargets(deck, input, source.template.theme);
  if (!theme.ok) return theme;
  const files = await writeTargets(deps, input, [...theme.value, ...projectTargets(deck)]);
  if (!files.ok) return files;
  // Files that ship with the template are copied beside the deck. One that cannot be read is skipped.
  for (const file of source.files) {
    const bytes = await source.read(file);
    if (bytes.ok) await deps.fs.writeBytes(join(input.dir, file), bytes.value);
  }
  return ok({ dir: input.dir, template: name, files: files.value });
}

/** Lays what the person typed over the metadata the template gave. */
function applyAnswers(meta: Deck['meta'], input: InitInput): void {
  if (input.lang !== undefined) meta.lang = input.lang;
  const brief = { request: input.brief?.request, look: input.brief?.look };
  if (brief.request !== undefined || brief.look !== undefined)
    meta.brief = {
      ...meta.brief,
      ...(brief.request === undefined ? {} : { request: brief.request }),
      ...(brief.look === undefined ? {} : { look: brief.look }),
    };
}
