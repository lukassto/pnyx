// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import type { Res } from '../errors';
import type { AgentsPort, ClockPort, FsPort } from '../ports';
import type { ServerSpec } from '../clients/types';
import { errorLines, registration } from './inspect';
import { commandLine } from './plan';
import type { Outcome, Status, Step } from './types';
import { applyWrite } from './write';
import type { WritePlan } from './write';

const C = APP_DEFAULTS.connect;

const outcome = (step: Step, status: Status, detail = ''): Outcome => ({
  id: step.agent.id,
  label: step.agent.label,
  status,
  command: step.argv === null ? null : commandLine(step.argv),
  detail,
  file: null,
  diff: [],
  backup: null,
});

/**
 * Connects one agent through its own add command. A list command, where there is one, tells first
 * whether the server is registered already. Without it a failed add that says "already exists"
 * counts as connected too, so running init twice is safe.
 */
export async function connectOne(
  port: Pick<AgentsPort, 'run'>,
  step: Step,
  name: string,
): Promise<Outcome> {
  if (step.argv === null) return outcome(step, 'printed');
  const known = await registration(port, step.agent, name);
  if (known === 'yes') return outcome(step, 'already');
  if (known === 'shim') return outcome(step, 'shim', commandLine(step.argv));
  const result = await port.run(step.argv, C.addTimeoutMs);
  if (result.shim === true) return outcome(step, 'shim', commandLine(step.argv));
  if (result.code === 0) return outcome(step, 'connected');
  const text = `${result.stdout}\n${result.stderr}`;
  return C.existsPattern.test(text)
    ? outcome(step, 'already')
    : outcome(step, 'failed', errorLines(result));
}

/** Disconnects one agent through its own remove command. Not registered counts as done. */
export async function removeOne(
  port: Pick<AgentsPort, 'run'>,
  step: Step,
  name: string,
): Promise<Outcome> {
  if (step.argv === null) return outcome(step, 'printed');
  const known = await registration(port, step.agent, name);
  if (known === 'no') return outcome(step, 'absent');
  if (known === 'shim') return outcome(step, 'shim', commandLine(step.argv));
  const result = await port.run(step.argv, C.removeTimeoutMs);
  if (result.shim === true) return outcome(step, 'shim', commandLine(step.argv));
  return result.code === 0 ? outcome(step, 'removed') : outcome(step, 'failed', errorLines(result));
}

/**
 * Edits the config file of one agent as planned. A file that already holds the entry is left
 * alone, so running init twice changes nothing the second time.
 */
export async function writeOne(
  home: Pick<FsPort, 'exists' | 'readText' | 'writeText'> | undefined,
  clock: Pick<ClockPort, 'now'>,
  step: Step,
  plan: Res<WritePlan>,
  spec: ServerSpec,
): Promise<Outcome> {
  if (!plan.ok || home === undefined)
    return outcome(step, 'failed', plan.ok ? '' : (plan.error[0]?.message ?? ''));
  const { file, diff, merged } = plan.value;
  const base = { ...outcome(step, 'already'), file, diff };
  if (!merged.changed) return base;
  const done = await applyWrite(home, clock, plan.value, spec);
  return done.ok
    ? { ...base, status: 'written', backup: done.value }
    : { ...outcome(step, 'failed', done.error[0]?.message ?? ''), file, diff };
}
