// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** One key press as the wizard sees it. `name` follows `node:readline` keypress names. */
export interface Key {
  readonly name?: string | undefined;
  /** The typed character, empty for control keys. */
  readonly ch?: string | undefined;
  readonly ctrl?: boolean | undefined;
  readonly shift?: boolean | undefined;
  readonly meta?: boolean | undefined;
}

/** How the look was answered: left to the agent, a built-in theme, a saved template or free words. */
export type LookAnswer =
  | { readonly kind: 'surprise' }
  | { readonly kind: 'theme' | 'template' | 'text'; readonly value: string };

/** What the person has answered so far. Absent keys were not asked or not answered yet. */
export interface Answers {
  title?: string;
  request?: string;
  look?: LookAnswer;
  dirChoice?: 'rename' | 'use';
}

export type DirState = 'missing' | 'empty' | 'nonempty' | 'file';

/** Everything the finished wizard hands to the project writer. */
export interface WizardResult {
  readonly dir: string;
  readonly title: string;
  readonly request: string;
  readonly look: LookAnswer;
  /** The agent id of `--agent`, the only way to a direct hand-off. */
  readonly agent: string | undefined;
  readonly aspect: string;
  readonly lang: string;
}

export type Phase = 'ask' | 'confirm' | 'create' | 'cancelled';

/** Facts the state machine needs. All synchronous, so the machine stays a pure function of keys. */
export interface WizardDeps {
  /** State of a folder, relative to the working folder. */
  readonly dirState: (dir: string) => DirState;
  savedTemplates(): readonly string[];
  /** The environment, for the language guess. */
  readonly env: (name: string) => string | undefined;
}

/** Answers given by flags: those steps are skipped. */
export interface Preset {
  dir?: string;
  title?: string;
  request?: string;
  look?: LookAnswer;
  /** An agent id from `--agent`. */
  agent?: string;
  /** `--no-launch`: the summary says create, not start. */
  noLaunch?: boolean;
}
