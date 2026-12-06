// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { CLI_DEFAULTS } from '../config/defaults';
import { findAgent } from './agents';
import { detectLang } from './lang';
import { folderFor, freeDir } from './folder';
import type { DirState, LookAnswer, WizardResult } from './types';

export interface FlagAnswers {
  readonly title: string | undefined;
  readonly request: string | undefined;
  readonly look: string | undefined;
  readonly agent: string | undefined;
  /** An explicit folder argument, relative to the working folder. */
  readonly dir: string | undefined;
}

export interface FlagDeps {
  readonly dirState: (dir: string) => DirState;
  savedTemplates(): readonly string[];
  readonly env: (name: string) => string | undefined;
}

/** `--look`: a built-in theme name, a saved template name, or else free words. */
export function lookFromFlag(value: string | undefined, saved: readonly string[]): LookAnswer {
  if (value === undefined || value === '' || value === 'surprise') return { kind: 'surprise' };
  if ((DEFAULTS.theme.builtIn as readonly string[]).includes(value))
    return { kind: 'theme', value };
  return saved.includes(value) ? { kind: 'template', value } : { kind: 'text', value };
}

/** The agent id of `--agent`: a known agent by id or command name. Nothing without the flag. */
export const agentFromFlag = (value: string | undefined): string | undefined =>
  value === undefined ? undefined : (findAgent(value)?.id ?? value);

/**
 * The answers of a run without questions. Missing values are the defaults. A folder made from the
 * title is renamed when it has files already, a folder given by the person is used as it is.
 */
export function resultFromFlags(f: FlagAnswers, deps: FlagDeps): WizardResult {
  const title = f.title ?? '';
  const request = f.request ?? '';
  let dir = folderFor(title, f.dir);
  if (f.dir === undefined && deps.dirState(dir) === 'nonempty') dir = freeDir(dir, deps.dirState);
  return {
    dir,
    title,
    request,
    look: lookFromFlag(f.look, deps.savedTemplates()),
    agent: agentFromFlag(f.agent),
    aspect: CLI_DEFAULTS.wizard.aspect,
    lang: detectLang(request !== '' ? request : title, deps.env),
  };
}
