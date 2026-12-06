// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { TerminalInfo } from '@pnyx/app';

type InitMode = 'interactive' | 'flags';

export interface ModeInput {
  readonly env: (name: string) => string | undefined;
  readonly terminal: TerminalInfo;
  readonly agentSession: boolean;
  readonly flags: { readonly yes: boolean; readonly noInput: boolean; readonly json: boolean };
  /** Which of the three answers came as flags. */
  readonly given: {
    readonly title: boolean;
    readonly request: boolean;
    readonly look: boolean;
  };
}

export interface ModeDecision {
  readonly mode: InitMode;
  /** Why the wizard does not ask. Plain identifiers for tests and `--verbose`, never shown. */
  readonly reason: string;
}

const on = (v: string | undefined): boolean => v !== undefined && v !== '' && v !== '0';

/**
 * Whether `pnyx new` asks questions. It asks only on a real terminal, never in an agent session or
 * in CI, and never when the person said not to, so a script can not block on a question.
 */
export function decideMode(i: ModeInput): ModeDecision {
  const skip = (reason: string): ModeDecision => ({ mode: 'flags', reason });
  if (i.flags.json) return skip('json');
  if (i.flags.yes) return skip('yes');
  if (i.flags.noInput) return skip('no-input');
  if (i.agentSession) return skip('agent-session');
  if (on(i.env('CI'))) return skip('ci');
  if (i.env('TERM') === 'dumb') return skip('dumb-terminal');
  if (!i.terminal.stdinTTY || !i.terminal.stdoutTTY) return skip('not-a-terminal');
  if (Object.values(i.given).every(Boolean)) return skip('all-answers-given');
  return { mode: 'interactive', reason: 'terminal' };
}
