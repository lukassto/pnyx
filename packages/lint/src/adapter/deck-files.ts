// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, fail, ok } from '@pnyx/core';
import type { Issue, Result } from '@pnyx/core';
import type { RenderOutput } from '@pnyx/render';
import { BrowserUnavailableError } from './ports';
import type { FsPort } from './ports';
import { ENV_PAGES } from '../config/generated';
import type { Deck, LintOptions } from './types';

/** The page of the rendered deck that the browser opens. */
export const ENTRY = ENV_PAGES.deck;

/** File content as text. */
export const decode = (content: string | Uint8Array): string =>
  typeof content === 'string' ? content : new TextDecoder().decode(content);

function failure(error: unknown): Issue[] {
  const code =
    error instanceof BrowserUnavailableError ? 'E_LINT_BROWSER_UNAVAILABLE' : 'E_LINT_PAGE_FAILED';
  return [errorIssue(code, { detail: error instanceof Error ? error.message : String(error) })];
}

/** Writes the deck into a scratch folder for the duration of `run`, then removes it. */
export async function withDeck<T>(
  fs: FsPort,
  output: RenderOutput,
  assets: LintOptions['assets'],
  run: (deck: Deck) => Promise<T>,
): Promise<Result<T>> {
  const dir = await fs.makeTempDir();
  try {
    for (const file of output.files) await fs.write(dir, file.path, file.content);
    for (const [path, bytes] of Object.entries(assets ?? {})) await fs.write(dir, path, bytes);
    const entry = output.files.find((f) => f.path === ENTRY);
    return ok(await run({ output, dir, index: entry === undefined ? '' : decode(entry.content) }));
  } catch (error) {
    return fail(failure(error));
  } finally {
    await fs.remove(dir);
  }
}
