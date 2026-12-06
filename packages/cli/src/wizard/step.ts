// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Style } from '../term/style';
import type { WizardKey } from '../messages/wizard';
import type { Answers, Key, Preset, WizardDeps } from './types';

/** What a step may read. The answers are shared and mutated by the step that owns them. */
export interface StepContext {
  readonly answers: Answers;
  readonly deps: WizardDeps;
  readonly preset: Preset;
  readonly style: Style;
  readonly size: { cols: number; rows: number };
  /** The folder the project would go into now. */
  dir(): string;
}

/** `next` and `back` move between steps, `editor` asks the driver to open $EDITOR, `cancel` stops the wizard. */
export type Outcome = 'next' | 'back' | 'editor' | 'cancel' | undefined;

/** One question. `U` is the state of that question while it is on screen. */
export interface Step<U> {
  readonly id: string;
  /** Position in "1/4", or 0 for a step without a number. */
  readonly num: number;
  readonly label: WizardKey;
  enter(c: StepContext): U;
  key(u: U, k: Key, name: string | undefined, c: StepContext): Outcome;
  render(u: U, c: StepContext): string[];
  /** Whether the answer is already known from flags, so the step is skipped. */
  skip?(c: StepContext): boolean;
  /** Text for Ctrl+E and how to take it back. */
  text?(u: U): string;
  setText?(u: U, text: string): void;
}

/** Arrow-like keys: j and k move in lists, but never while typing a filter. */
export const LIST_KEYS: Readonly<Record<string, string>> = { j: 'down', k: 'up' };

export const isBack = (k: Key, name: string | undefined, leftGoesBack: boolean): boolean =>
  k.name === 'escape' ||
  (k.name === 'tab' && k.shift === true) ||
  (leftGoesBack && name === 'left');
