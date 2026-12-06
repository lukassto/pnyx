// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok, parseDeck } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { asProblems, failWith, problem } from '../errors';
import type { Res } from '../errors';
import { dirname, join } from '../paths';
import type { ServiceDeps } from '../ports';
import { locateDeck } from './deck';

/** `ref:path` where the ref is longer than one letter, so `C:\deck.md` stays a path. */
const GIT_SPEC = /^([^:\\]{2,}):(.+)$/;

export interface DiffSource {
  /** What the person typed, for messages. */
  readonly spec: string;
  readonly deck: Deck;
  /** A deck file the build can read: the file itself or a temporary copy of a git revision. */
  readonly file: string;
  readonly temporary: boolean;
}

/** Splits `ref:path` into its parts, or undefined when the text is no git spec. */
export const splitGitSpec = (spec: string): { ref: string; path: string } | undefined => {
  const m = GIT_SPEC.exec(spec);
  return m?.[1] === undefined || m[2] === undefined ? undefined : { ref: m[1], path: m[2] };
};

function parse(spec: string, text: string): Res<Deck> {
  const parsed = parseDeck(text);
  return parsed.ok
    ? ok(parsed.value.deck)
    : fail(asProblems(parsed.error).map((p) => ({ ...p, file: spec })));
}

/**
 * A deck from a file or from a git revision. A revision is written next to the deck path as a
 * temporary file only when `keep` is set, because a visual diff has to build it.
 */
export async function readSource(
  deps: Pick<ServiceDeps, 'fs' | 'git'>,
  spec: string,
  side: 'a' | 'b',
  keep: boolean,
): Promise<Res<DiffSource>> {
  const git = splitGitSpec(spec);
  if (git === undefined || (await deps.fs.exists(spec))) {
    const where = await locateDeck(deps.fs, spec);
    const text = await deps.fs.readText(where.file);
    if (!text.ok)
      return fail([
        problem('E_CLI_DIFF_READ', { what: spec, detail: text.error[0]?.message ?? '' }),
      ]);
    const deck = parse(spec, text.value);
    return deck.ok ? ok({ spec, deck: deck.value, file: where.file, temporary: false }) : deck;
  }
  if (deps.git === undefined)
    return failWith('E_CLI_DIFF_NO_GIT', { what: spec, detail: 'no git port' });
  const text = await deps.git.show(git.ref, git.path);
  if (!text.ok) return text;
  const deck = parse(spec, text.value);
  if (!deck.ok) return deck;
  const file = join(dirname(git.path), `.pnyx-diff-${side}.md`);
  if (keep) {
    const written = await deps.fs.writeText(file, text.value);
    if (!written.ok) return written;
  }
  return ok({ spec, deck: deck.value, file, temporary: keep });
}
