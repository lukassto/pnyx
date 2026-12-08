// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, fail, ok, parseDeck, slideFiles } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { asProblems } from '../errors';
import type { Problem, Res } from '../errors';
import { dirname, extname, join, normalize } from '../paths';
import type { FsPort } from '../ports';

export interface DeckLocation {
  /** Deck file, relative to the project root. */
  readonly file: string;
  /** Folder of the deck. Every asset path in the deck is relative to it. */
  readonly dir: string;
}

export interface LoadedDeck extends DeckLocation {
  readonly deck: Deck;
  readonly source: string;
  readonly warnings: readonly Problem[];
}

/** A deck argument is a `.md` file or a folder that holds `deck.md`. */
export async function locateDeck(
  fs: Pick<FsPort, 'list'>,
  arg: string | undefined,
  fallback: string = APP_DEFAULTS.files.deck,
): Promise<DeckLocation> {
  const given = normalize(arg ?? fallback).replace(/\/$/, '') || '.';
  if (extname(given) === '.md') return { file: given, dir: dirname(given) };
  const isFolder = (await fs.list(given)).ok;
  if (isFolder) return { file: join(given, APP_DEFAULTS.files.deck), dir: given };
  return { file: given, dir: dirname(given) };
}

/** Reads and parses the deck that an argument names: a file, a folder or the default. */
export async function loadDeck(
  deps: { fs: FsPort },
  arg: string | undefined,
  fallback?: string,
): Promise<Res<LoadedDeck>> {
  const where = await locateDeck(deps.fs, arg, fallback);
  const source = await deps.fs.readText(where.file);
  if (!source.ok) return source;
  const parsed = parseDeck(source.value);
  if (!parsed.ok) return fail(withFile(asProblems(parsed.error), where.file));
  return ok({
    ...where,
    deck: parsed.value.deck,
    source: source.value,
    warnings: withFile(asProblems(parsed.value.warnings), where.file),
  });
}

/** Names the source file on each problem, so output from several files stays clear. */
function withFile(list: readonly Problem[], file: string): Problem[] {
  return list.map((p) => ({ ...p, file }));
}

/** Local files a deck refers to: images, card images, posters, videos and the brand logo. Paths are relative to the deck folder. */
export function referencedPaths(deck: Deck, themeLogo?: string): string[] {
  const paths = new Set<string>();
  for (const slide of deck.slides) {
    const files = slideFiles(slide);
    for (const src of [...files.images, ...files.videos]) paths.add(src);
  }
  for (const p of [deck.meta.brand?.logo, themeLogo]) if (p !== undefined) paths.add(p);
  return [...paths];
}

/** Loads the files a deck refers to. A missing file is an error with the slide that uses it. */
export async function loadAssets(
  fs: Pick<FsPort, 'readBytes'>,
  dir: string,
  paths: readonly string[],
  deck?: Deck,
): Promise<Res<Record<string, Uint8Array>>> {
  const assets: Record<string, Uint8Array> = {};
  const issues: Problem[] = [];
  for (const path of paths) {
    const bytes = await fs.readBytes(join(dir, path));
    if (bytes.ok) assets[path] = bytes.value;
    else if (bytes.error.some((p) => p.code === 'E_FS_NOT_FOUND')) {
      const at = deck?.slides.findIndex((s) => {
        const files = slideFiles(s);
        return files.images.includes(path) || files.videos.includes(path);
      });
      const video = deck?.slides.some((s) => slideFiles(s).videos.includes(path)) === true;
      issues.push(
        errorIssue(
          video ? 'E_RENDER_VIDEO_MISSING' : 'E_RENDER_IMAGE_MISSING',
          { src: path },
          { path, ...(at === undefined || at < 0 ? {} : { slide: at + 1 }) },
        ),
      );
    } else issues.push(...bytes.error);
  }
  return issues.length > 0 ? fail(issues) : ok(assets);
}
