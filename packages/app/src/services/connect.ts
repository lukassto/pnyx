// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { AGENT_TABLE } from '../connect/agent-table';
import { runChecks } from '../connect/after';
import type { RegisteredAgent, RegisteredCheck } from '../connect/after';
import { targetOf } from '../connect/config-targets';
import { connectStep, detectAgents, removeStep, resolveAgent } from '../connect/plan';
import { connectOne, removeOne, writeOne } from '../connect/run';
import { chooseCommand } from '../connect/server-command';
import type { ChosenCommand } from '../connect/server-command';
import type { AgentDef, Outcome, ServerCheck, Step } from '../connect/types';
import { previewWrite } from '../connect/write';
import type { WritePlan } from '../connect/write';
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
  /** `--write`: edit the config file of every agent that has a documented one. */
  readonly write: boolean;
  /** The version that is running, to tell whether the `pnyx` on PATH is this one. */
  readonly version: string;
  /** Builds the text shown above the question: what was found, what would run, and any notes. */
  readonly preface: (
    plan: readonly Outcome[],
    missing: readonly string[],
    notes: readonly string[],
  ) => string;
}

export interface ConnectOutput {
  readonly mode: 'connect' | 'remove' | 'dry-run';
  /** Agents that were looked for and not found, only with `--agent`. */
  readonly missing: readonly string[];
  /** Found agents with the command that is run or the file that is edited, or neither when the snippet is printed. */
  readonly plan: readonly Outcome[];
  readonly outcomes: readonly Outcome[];
  /** Whether the person said yes, or `--yes` did. */
  readonly confirmed: boolean;
  /** Whether the question was asked, so its text was on the screen already. */
  readonly asked: boolean;
  /** The server of this install, started and asked for its tools. */
  readonly server: ServerCheck | null;
  /** The command that was registered, started as an agent would. Null: it was not run. */
  readonly registeredCommand: RegisteredCheck | null;
  /** Per agent: whether its own list command shows the entry, or the file that was written. */
  readonly registered: readonly RegisteredAgent[];
  /** For each agent that has the server now: what loads it in a running session, or null for a new session. */
  readonly reload: readonly {
    readonly id: string;
    readonly label: string;
    readonly command: string | null;
  }[];
  /** The command the agents are given, and where it comes from. */
  readonly command: { readonly line: string; readonly source: ChosenCommand['source'] };
  /** What the person should know before answering, such as the slow start with npx. */
  readonly notes: readonly string[];
}

type Deps = Pick<ServeDeps, 'agents' | 'terminal' | 'system' | 'clock' | 'userHome'>;

const noteFor = (chosen: ChosenCommand, version: string): string =>
  chosen.source === 'global'
    ? conn('noteGlobal', { version })
    : chosen.source === 'mismatch'
      ? conn('noteMismatch', { found: chosen.found, version })
      : conn('noteNpx');

function selectAgents(
  deps: Deps,
  agent: string | undefined,
): Res<{ wanted: readonly AgentDef[]; missing: string[] }> {
  const found = detectAgents(deps.agents);
  if (agent === undefined) return ok({ wanted: found, missing: [] });
  const one = resolveAgent(agent);
  if (one === undefined)
    return failWith('E_CLI_USAGE_BAD_VALUE', {
      value: agent,
      option: '--agent',
      expected: `Use one of: ${AGENT_TABLE.map((a) => a.id).join(', ')}.`,
    });
  const wanted = found.filter((a) => a.id === one.id);
  return ok({ wanted, missing: wanted.length === 0 ? [one.id] : [] });
}

const planOutcome = (step: Step, preview: Res<WritePlan> | undefined): Outcome => {
  const base = {
    id: step.agent.id,
    label: step.agent.label,
    status: 'printed',
    command: step.argv === null ? null : step.argv.join(' '),
    detail: '',
    file: null,
    diff: [],
    backup: null,
  } as const;
  if (step.write === null || preview === undefined) return base;
  const file = `~/${step.write.file}`;
  if (!preview.ok)
    return { ...base, status: 'failed', file, detail: preview.error[0]?.message ?? '' };
  return {
    ...base,
    status: preview.value.merged.changed ? 'printed' : 'already',
    file,
    diff: preview.value.diff,
  };
};

type Previews = ReadonlyMap<string, Res<WritePlan>>;

/** The edits of config files, worked out without writing anything. */
async function previewAll(
  deps: Deps,
  steps: readonly Step[],
  spec: ChosenCommand['spec'],
): Promise<Previews> {
  const previews = new Map<string, Res<WritePlan>>();
  for (const s of steps)
    if (s.write !== null)
      previews.set(s.agent.id, await previewWrite(deps.userHome, s.agent, s.write, spec));
  return previews;
}

/** Whether a step changes anything: it runs a command, or its file would change. */
const changes =
  (previews: Previews) =>
  (s: Step): boolean => {
    const preview = previews.get(s.agent.id);
    return s.write === null
      ? s.argv !== null
      : preview?.ok === true && preview.value.merged.changed;
  };

async function execute(
  deps: Deps,
  input: ConnectInput,
  steps: readonly Step[],
  previews: Previews,
  spec: ChosenCommand['spec'],
): Promise<Outcome[]> {
  const outcomes: Outcome[] = [];
  for (const step of steps) {
    const preview = previews.get(step.agent.id);
    outcomes.push(
      step.write !== null && preview !== undefined
        ? await writeOne(deps.userHome, deps.clock, step, preview, spec)
        : await (input.remove ? removeOne : connectOne)(deps.agents, step, spec.name),
    );
  }
  return outcomes;
}

const LOADED: readonly string[] = ['connected', 'already', 'written'];

/**
 * `pnyx init`: finds the installed agents, shows the commands, asks once and runs each agent's own
 * add command. An agent that has no add command, or any agent with `--write`, gets its config
 * file edited instead: only the pnyx entry, after the diff was shown and with a backup copy. It
 * never runs an add command that asks questions. After connecting it runs the checks.
 */
export async function connectService(deps: Deps, input: ConnectInput): Promise<Res<ConnectOutput>> {
  const chosen = await chooseCommand(deps.agents, input.version);
  const spec = chosen.spec;
  const selected = selectAgents(deps, input.agent);
  if (!selected.ok) return selected;
  const { wanted, missing } = selected.value;
  // In a terminal without --yes the question shows the diff, so an agent with no add command is
  // offered its file as part of that one question.
  const offered = !input.yes && deps.system.interactive();
  const writing = (a: AgentDef): boolean =>
    input.write || (offered && targetOf(a.id) !== undefined && typeof a.add !== 'function');
  const steps = wanted.map((a) =>
    input.remove ? removeStep(a, spec) : connectStep(a, spec, writing),
  );
  const previews = await previewAll(deps, steps, spec);
  const notes =
    missing.length === 0 && wanted.length > 0 && !input.remove
      ? [noteFor(chosen, input.version)]
      : [];
  const base = {
    mode: input.dryRun ? 'dry-run' : input.remove ? 'remove' : 'connect',
    missing,
    notes,
    plan: steps.map((s) => planOutcome(s, previews.get(s.agent.id))),
    command: { line: [spec.command, ...spec.args].join(' '), source: chosen.source },
  } as const;
  const rest = {
    outcomes: [],
    confirmed: false,
    asked: false,
    server: null,
    registeredCommand: null,
    registered: [],
    reload: [],
  };
  // A dry run returns before the question, so it never asks and never runs a command.
  if (input.dryRun) return ok({ ...base, ...rest });
  const runnable = steps.filter(changes(previews));
  let confirmed = input.yes || runnable.length === 0;
  const asked = !confirmed;
  if (asked) {
    if (!deps.system.interactive()) return failWith('E_CLI_NEEDS_TERMINAL', { command: 'init' });
    const question = conn(input.remove ? 'confirmRemove' : 'confirmConnect', {
      count: runnable.length,
    });
    confirmed = await deps.terminal.confirm(
      `${input.preface(base.plan, missing, notes)}\n${question}`,
      true,
    );
    if (!confirmed) return failWith('E_CLI_NOT_CONFIRMED');
  }
  const outcomes = await execute(deps, input, steps, previews, spec);
  // Removing registers nothing, so there is no server to check afterwards.
  if (input.remove) return ok({ ...base, ...rest, outcomes, confirmed, asked });
  const checks = await runChecks(deps.agents, steps, outcomes, spec);
  const loaded = new Set(outcomes.filter((o) => LOADED.includes(o.status)).map((o) => o.id));
  const reload = steps
    .filter((s) => loaded.has(s.agent.id))
    .map((s) => ({ id: s.agent.id, label: s.agent.label, command: s.agent.reload }));
  return ok({ ...base, outcomes, confirmed, asked, reload, ...checks });
}
