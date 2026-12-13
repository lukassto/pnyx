// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, instantiateTemplate, ok, serializeDeck, serializePnyxFile } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { asProblems, failWith } from '../errors';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { loadDeck, referencedPaths, themeFiles } from './deck';
import { copyFiles, textBytes } from './fs-util';
import type { FileEntry } from './fs-util';
import { findTemplate, hasManifest, listTemplates, storesOf } from './template-store';
import type { TemplateSource, TemplateSummary } from './template-store';
import { isBuiltinTheme, readThemeFile } from './theme-load';

/** Lists the templates a project can use. */
export const templateList = (deps: ServiceDeps, templatesDir: string): Promise<TemplateSummary[]> =>
  listTemplates(deps, templatesDir);

/** Reads one template by name. */
export const templateShow = (
  deps: ServiceDeps,
  templatesDir: string,
  name: string,
): Promise<Res<TemplateSource>> => findTemplate(deps, templatesDir, name);

export interface ApplyInput {
  readonly name: string;
  readonly dir: string;
  readonly values: Readonly<Record<string, string>>;
  readonly templatesDir: string;
  readonly force: boolean;
}

/** Fills a template into a folder: deck.md in canonical form, plus its theme and asset files. */
export async function templateApply(
  deps: ServiceDeps,
  input: ApplyInput,
): Promise<Res<{ files: readonly FileEntry[]; warnings: readonly Problem[] }>> {
  const found = await findTemplate(deps, input.templatesDir, input.name);
  if (!found.ok) return found;
  const source = found.value;
  const filled = instantiateTemplate(source.template, source.deck, input.values);
  if (!filled.ok) return fail(asProblems(filled.error));
  const target = join(input.dir, APP_DEFAULTS.files.deck);
  if (!input.force && (await deps.fs.exists(target)))
    return failWith('E_FS_EXISTS', { path: target });
  const deckText = serializeDeck(filled.value.deck);
  const written = await deps.fs.writeText(target, deckText);
  if (!written.ok) return written;
  const files: FileEntry[] = [{ path: target, bytes: textBytes(deckText) }];
  for (const file of source.files) {
    const bytes = await source.read(file);
    if (!bytes.ok) return bytes;
    const to = join(input.dir, file);
    if (!input.force && (await deps.fs.exists(to))) continue;
    const result = await deps.fs.writeBytes(to, bytes.value);
    if (!result.ok) return result;
    files.push({ path: to, bytes: bytes.value.length });
  }
  return ok({ files, warnings: asProblems(filled.value.warnings) });
}

export interface SaveInput {
  readonly name: string;
  readonly deck: string | undefined;
  readonly user: boolean;
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  /** Variables as `key=Label`. The deck uses them as `{{key}}`. */
  readonly variables: readonly string[];
  readonly templatesDir: string;
  readonly force: boolean;
}

/** The template manifest. Built-in themes are named, a theme file is copied beside the deck instead. */
function manifestOf(input: SaveInput, themeRef: string | undefined) {
  const variables = input.variables.map((v) => {
    const [key = '', ...label] = v.split('=');
    return {
      key,
      label: label.join('=') || key,
      type: 'text' as const,
      required: false,
      default: '',
    };
  });
  return {
    name: input.name,
    title: input.title ?? input.name,
    ...(input.description === undefined ? {} : { description: input.description }),
    deck: APP_DEFAULTS.files.deck,
    ...(themeRef !== undefined && isBuiltinTheme(themeRef) ? { theme: themeRef } : {}),
    variables,
  };
}

async function writeParts(
  store: { fs: ServiceDeps['fs'] },
  parts: readonly (readonly [string, string])[],
): Promise<Res<FileEntry[]>> {
  const files: FileEntry[] = [];
  for (const [path, text] of parts) {
    const result = await store.fs.writeText(path, text);
    if (!result.ok) return result;
    files.push({ path, bytes: textBytes(text) });
  }
  return ok(files);
}

/** Saves a deck folder as a template: the deck, its theme file and the files it refers to. */
export async function templateSave(
  deps: ServiceDeps,
  input: SaveInput,
): Promise<Res<{ dir: string; files: readonly FileEntry[] }>> {
  if (!APP_DEFAULTS.name.test(input.name))
    return failWith('E_CLI_NAME_INVALID', { name: input.name });
  const store = storesOf(deps, input.templatesDir).find((s) =>
    input.user ? s.origin === 'user' : s.origin === 'project',
  );
  if (store === undefined) return failWith('E_FS_NOT_FOUND', { path: 'user templates' });
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  const { deck, dir, source } = loaded.value;
  const base = join(store.base, input.name);
  if (!input.force && (await hasManifest(store, base)))
    return failWith('E_FS_EXISTS', { path: base });
  const themeRef = deck.meta.theme;
  let fromTheme: string[] = [];
  let themeFile: string | undefined;
  // A built-in theme is named by the deck, only a theme file of the project has to travel with the template.
  if (themeRef !== undefined && !isBuiltinTheme(themeRef)) {
    themeFile = themeRef;
    const theme = await readThemeFile(deps.fs, join(dir, themeRef));
    if (!theme.ok) return theme;
    fromTheme = themeFiles(theme.value);
  }
  const manifest = manifestOf(input, themeRef);
  const manifestText = serializePnyxFile('template', manifest);
  if (!manifestText.ok) return fail(asProblems(manifestText.error));
  const extra = [
    ...referencedPaths(deck, fromTheme),
    ...(themeFile === undefined ? [] : [themeFile]),
  ];
  const copied = await copyFiles(
    deps.fs,
    store.fs,
    extra.map((p) => ({ from: join(dir, p), to: join(base, p) })),
    true,
  );
  if (!copied.ok) return copied;
  const files = await writeParts(store, [
    [join(base, APP_DEFAULTS.files.templateManifest), manifestText.value],
    [join(base, APP_DEFAULTS.files.deck), source],
  ]);
  if (!files.ok) return files;
  return ok({ dir: base, files: [...files.value, ...copied.value] });
}
