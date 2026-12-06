// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { serverSpec } from '../clients/spec';
import { AGENT_TABLE } from '../connect/agent-table';
import { checkServer } from '../connect/check';
import { registration } from '../connect/inspect';
import { connectStep, detectAgents, removeStep, resolveAgent } from '../connect/plan';
import { connectOne, removeOne } from '../connect/run';
import type { AgentDef, Outcome, Registered, ServerCheck, Step } from '../connect/types';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { conn } from '../messages/connect';
import type { ServeDeps } from '../ports';

export interface ConnectInput {
  /** `--agent`: only this one. */
  readonly agent: string | undefined;
  readonly yes: boolean;
  readonly dryRun: boolean;
  readonly remove: boolean;
  /** Builds the text shown above the question: what was found and what would run. */
  readonly preface: (plan: readonly Outcome[], missing: readonly string[]) => string;
}

export interface ConnectOutput {
  readonly mode: 'connect' | 'remove' | 'dry-run';
  /** Agents that were looked for and not found, only with `--agent`. */
  readonly missing: readonly string[];
  /** Found agents with the command that is run, or null when the snippet is printed. */
  readonly plan: readonly Outcome[];
  readonly outcomes: readonly Outcome[];
  /** Whether the person said yes, or `--yes` did. */
  readonly confirmed: boolean;
  /** Whether the question was asked, so its text was on the screen already. */
  readonly asked: boolean;
  readonly server: ServerCheck | null;
  readonly registered: readonly { id: string; label: string; registered: Registered }[];
}

type Deps = Pick<ServeDeps, 'agents' | 'terminal' | 'system'>;

const planOf = (steps: readonly Step[]): Outcome[] =>
  steps.map((s) => ({
    id: s.agent.id,
    label: s.agent.label,
    status: 'printed',
    command: s.argv === null ? null : s.argv.join(' '),
    detail: '',
  }));

/**
 * `pnyx init`: finds the installed agents, shows the commands, asks once and runs each agent's own
 * add command. It never edits an agent's files. After connecting it checks the server and, where an
 * agent has a list command, that pnyx is registered.
 */
export async function connectService(deps: Deps, input: ConnectInput): Promise<Res<ConnectOutput>> {
  const spec = serverSpec();
  let wanted: readonly AgentDef[] = detectAgents(deps.agents);
  let missing: string[] = [];
  if (input.agent !== undefined) {
    const one = resolveAgent(input.agent);
    if (one === undefined)
      return failWith('E_CLI_USAGE_BAD_VALUE', {
        value: input.agent,
        option: '--agent',
        expected: `Use one of: ${AGENT_TABLE.map((a) => a.id).join(', ')}.`,
      });
    wanted = wanted.filter((a) => a.id === one.id);
    missing = wanted.length === 0 ? [one.id] : [];
  }
  const steps = wanted.map((a) => (input.remove ? removeStep(a, spec) : connectStep(a, spec)));
  const mode = input.dryRun ? 'dry-run' : input.remove ? 'remove' : 'connect';
  const base = { mode, missing, plan: planOf(steps) } as const;
  const runnable = steps.filter((s) => s.argv !== null);
  const rest = { outcomes: [], confirmed: false, asked: false, server: null, registered: [] };
  // A dry run returns before the question, so it never asks and never runs a command.
  if (input.dryRun) return ok({ ...base, ...rest });
  let confirmed = input.yes || runnable.length === 0;
  const asked = !confirmed;
  if (asked) {
    if (!deps.system.interactive()) return failWith('E_CLI_NEEDS_TERMINAL', { command: 'init' });
    const question = conn(input.remove ? 'confirmRemove' : 'confirmConnect', {
      count: runnable.length,
    });
    confirmed = await deps.terminal.confirm(
      `${input.preface(base.plan, missing)}\n${question}`,
      true,
    );
    if (!confirmed) return failWith('E_CLI_NOT_CONFIRMED');
  }
  const outcomes: Outcome[] = [];
  for (const step of steps)
    outcomes.push(await (input.remove ? removeOne : connectOne)(deps.agents, step, spec.name));
  // Removing registers nothing, so there is no server to check afterwards.
  if (input.remove) return ok({ ...base, ...rest, outcomes, confirmed, asked });
  const server = await checkServer(deps.agents);
  const done = new Set(
    outcomes.filter((o) => o.status === 'connected' || o.status === 'already').map((o) => o.id),
  );
  const registered = await Promise.all(
    steps
      .filter((s) => done.has(s.agent.id))
      .map(async (s) => ({
        id: s.agent.id,
        label: s.agent.label,
        registered: await registration(deps.agents, s.agent, spec.name),
      })),
  );
  return ok({ ...base, outcomes, confirmed, asked, server, registered });
}
