// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { detectGround, detectProfile } from '../banner';
import type { BannerPlan } from '../banner';
import type { Output } from '../commands/types';
import { CLI_DEFAULTS } from '../config/defaults';
import { cliProblem } from '../problems';
import type { Problem, Res } from '@pnyx/app';
import { agentSessionOf, handoffPrompt, listTemplates } from '@pnyx/app';
import { bannerStep } from './banner-step';
import { makeStyle } from '../term/style';
import type { Style } from '../term/style';
import { findAgent, launchArgv } from './agents';
import type { AgentInfo } from './agents';
import { resultFromFlags } from './flags';
import type { FlagAnswers } from './flags';
import { decideMode } from './mode';
import { endLines, progressLines } from './output';
import { createProject } from './project';
import { runWizard } from './run-wizard';
import { frame, SCREEN } from './screen';
import { prefetchDirs, presetOf } from './init-support';
import type { InitRunInput } from './init-types';
import type { DirState, WizardResult } from './types';
import { wiz } from '../messages/wizard';

export type { InitRunInput } from './init-types';

const W = CLI_DEFAULTS.wizard;

const NAMES: Record<string, string> = {
  title: '--title',
  request: '--request',
  look: '--look',
};

/** The note that lists the flags for the answers a run without questions did not get. */
function defaultsNote(a: FlagAnswers): Problem | undefined {
  const missing = (['title', 'request', 'look'] as const).filter((k) => a[k] === undefined);
  if (missing.length === 0) return undefined;
  return cliProblem(
    'E_CLI_NEW_DEFAULTS',
    { missing: missing.join(', '), flags: missing.map((k) => NAMES[k]).join(', ') },
    'warning',
  );
}

function styleFor(i: InitRunInput, plan: BannerPlan): Style {
  const env = (n: string): string | undefined => i.deps.system.env(n);
  const profile = i.flags.color ? detectProfile(env, i.deps.system.terminal().stdoutTTY) : 'mono';
  return makeStyle(profile, plan.show ? plan.ground : detectGround(env));
}

type Ports = NonNullable<InitRunInput['deps']['wizard']>;

/** Asks the questions in a terminal, or reads the flags. Null means the person cancelled. */
async function chooseResult(
  i: InitRunInput,
  ports: Ports | undefined,
  style: Style,
): Promise<WizardResult | null> {
  const env = (n: string): string | undefined => i.deps.system.env(n);
  const saved = (await listTemplates(i.deps, i.templatesDir))
    .filter((t) => t.origin !== 'builtin')
    .map((t) => t.name);
  // Questions look folders up one by one as they go. Flags need every answer's folder up front.
  const known = ports ? new Map<string, DirState>() : await prefetchDirs(i);
  const facts = {
    dirState: (d: string) => ports?.dirState(i.cwd, d) ?? known.get(d) ?? ('missing' as const),
    savedTemplates: () => saved,
    env,
  };
  if (ports === undefined) return resultFromFlags(i.answers, facts);
  return runWizard(ports.io, { style, deps: facts, preset: presetOf(i, saved) });
}

interface Finale {
  readonly i: InitRunInput;
  readonly ports: Ports;
  readonly style: Style;
  readonly result: WizardResult;
  readonly names: readonly string[];
  readonly end: readonly string[];
  readonly data: Record<string, unknown>;
  readonly dir: string;
  readonly launch: ReturnType<typeof handoffOf>;
}

/** Animates the progress lines, prints the hand-over and starts the agent when asked to. */
async function playFinale(f: Finale): Promise<Res<Output>> {
  const { ports, style, result, names, launch } = f;
  const io = ports.io;
  const rows = progressLines(style, result, names).length;
  io.write(SCREEN.hideCursor);
  const total = W.lineMs * (rows - 1) + W.lineMs;
  for (let t = 0, prev = 0; t <= total; t += W.spinMs) {
    io.write(frame(progressLines(style, result, names, t), prev));
    prev = rows;
    await io.sleep(W.spinMs);
  }
  io.write(SCREEN.showCursor + f.end.join('\n') + '\n');
  if (launch === undefined) return ok({ data: f.data, lines: [] });
  await io.sleep(W.handoverMs);
  const abs = await f.i.deps.fs.absolute(f.dir);
  if (!abs.ok) return abs;
  const ran = await ports.launcher.launch(launch.argv, abs.value);
  if ('error' in ran) {
    io.write(`${wiz('handoverFailed', { agent: launch.agent.label, detail: ran.error })}\n`);
    return ok({ data: f.data, lines: [], exit: CLI_DEFAULTS.exit.failure });
  }
  return ok({ data: f.data, lines: [], exit: ran.code });
}

/** The wizard ports when this run asks questions in a terminal, else undefined. */
function interactivePorts(i: InitRunInput, agentSession: boolean): Ports | undefined {
  const env = (n: string): string | undefined => i.deps.system.env(n);
  const decision = decideMode({
    env,
    terminal: i.deps.system.terminal(),
    agentSession,
    flags: { yes: i.flags.yes, noInput: i.flags.noInput, json: i.flags.json },
    given: {
      title: i.answers.title !== undefined,
      request: i.answers.request !== undefined,
      look: i.answers.look !== undefined,
    },
  });
  return decision.mode === 'interactive' ? i.deps.wizard : undefined;
}

/** The agent the person picked and the command that starts it, when both exist. */
function handoffOf(result: WizardResult): { agent: AgentInfo; argv: string[] } | undefined {
  const agent = result.agent === undefined ? undefined : findAgent(result.agent);
  const argv = agent === undefined ? null : launchArgv(agent, handoffPrompt());
  return agent !== undefined && argv !== null ? { agent, argv } : undefined;
}

/** The machine-readable summary of a created project, the same for terminal and `--json` runs. */
function outputData(
  made: { dir: string; template: string; files: unknown },
  result: WizardResult,
  handoff: ReturnType<typeof handoffOf>,
  launched: boolean,
): Record<string, unknown> {
  return {
    dir: made.dir,
    template: made.template,
    files: made.files,
    title: result.title,
    lang: result.lang,
    look: result.look,
    agent: result.agent ?? null,
    handoff: { command: handoff?.argv ?? null, prompt: handoffPrompt(), launched },
  };
}

/** Runs `pnyx new`: banner, questions or flags, the project, progress and the hand-over. */
export async function runInit(i: InitRunInput): Promise<Res<Output>> {
  const { deps } = i;
  const agentSession = agentSessionOf((n) => deps.system.env(n)) !== undefined;
  const ports = interactivePorts(i, agentSession);
  const plan = await bannerStep(i, agentSession);
  const style = styleFor(i, plan);
  const result = await chooseResult(i, ports, style);
  if (result === null) return ok({ data: { cancelled: true }, lines: [], exit: W.cancelExit });
  const dir = i.rel(result.dir);
  if (!dir.ok) return dir;
  const made = await createProject(
    deps,
    { ...result, dir: dir.value ?? '.' },
    {
      templatesDir: i.templatesDir,
      template: i.template,
      theme: i.theme,
      eject: i.flags.eject,
      force: i.flags.force,
    },
  );
  if (!made.ok) return made;
  const handoff = handoffOf(result);
  const launch = ports !== undefined && handoff !== undefined && !i.flags.noLaunch;
  // Only a person at a real terminal gets the clipboard, and not when the agent starts right away.
  const copied = ports !== undefined && !launch && (await ports.clipboard.copy(handoffPrompt()));
  const end = endLines(style, result, {
    handoff: launch,
    platform: deps.system.platform(),
    copied,
  });
  const data = outputData(made.value, result, handoff, launch);
  if (ports === undefined) {
    const note = i.flags.yes ? undefined : defaultsNote(i.answers);
    return ok({
      data,
      lines: [...progressLines(style, result, made.value.names), ...end],
      ...(note ? { warnings: [note] } : {}),
    });
  }
  return playFinale({
    i,
    ports,
    style,
    result,
    names: made.value.names,
    end,
    data,
    dir: dir.value ?? '.',
    launch: launch ? handoff : undefined,
  });
}
