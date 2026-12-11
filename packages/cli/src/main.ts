// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { HANDLERS } from './commands/index';
import type { CommandContext, CommandDef, Output, ParsedArgs } from './commands/types';
import { resolveAccepted } from './config/accept';
import { isTrustLevel, resolveTrust } from './config/trust';
import { configFromEnv } from './config/env';
import { mergeSettings, parseConfig } from './config/load';
import type { Config, Settings } from './config/schema';
import { CLI_DEFAULTS } from './config/defaults';
import {
  agentSessionOf,
  APP_DEFAULTS,
  createAccept,
  createMarking,
  createTrust,
  failWith,
  refuseInAgentSession,
  relativeToRoot,
} from '@pnyx/app';
import { cliProblem } from './problems';
import type { Problem, Res } from '@pnyx/app';
import type { Host } from './cli/host';
import { exitCodeFor } from './cli/exit';
import { helpFor } from './cli/help';
import { jsonSuccess } from './cli/output';
import { printFailure, printSuccess } from './cli/print';
import type { Format } from './cli/print';
import { parseCommandLine } from './cli/parse';
import type { Parsed } from './cli/parse';
import { debugOn } from './cli/crash';
import { showHome } from './cli/home';
import { ui } from './messages/ui';
import { createTerm } from './term/term';
import type { LookFlags, Term } from './term/term';

const TRUE = new Set(['1', 'true', 'yes', 'on']);
const FALSE = new Set(['0', 'false', 'no', 'off']);

/** The accept port of a command: flag, then environment, then the presets of the project file. */
function acceptPort(flag: unknown, settings: Settings) {
  const accepted = resolveAccepted(flag, settings.acceptEnv, {
    entries: settings.acceptProject,
    file: settings.acceptFile,
  });
  return createAccept(accepted.hosts, accepted);
}

/** The trust port of a command: flag, then environment, then `strict` or `extended` of the project file. */
function trustPort(flag: unknown, settings: Settings) {
  const resolved = resolveTrust(isTrustLevel(flag) ? flag : undefined, settings.trustEnv, {
    level: settings.trustProject,
    file: settings.acceptFile,
  });
  return createTrust(resolved.owner, resolved.ignored);
}

/**
 * `--trust` is checked before the command runs: a wrong level is a usage error, and an agent
 * session may not grant itself free mode with a flag. The owner sets it in the environment or the
 * config file instead.
 */
function checkTrustFlag(flag: unknown, env: (name: string) => string | undefined): Res<void> {
  if (flag === undefined) return ok(undefined);
  if (!isTrustLevel(flag))
    return failWith('E_CLI_USAGE_BAD_VALUE', {
      value: typeof flag === 'string' ? flag : '',
      option: '--trust',
      expected: 'Use strict, extended or custom.',
    });
  return refuseInAgentSession(env, '--trust');
}

async function settingsFor(host: Host, cwd: string, args: ParsedArgs) {
  const explicit = typeof args.values.config === 'string' ? args.values.config : undefined;
  const found = await host.findConfig(cwd, explicit);
  let fromFile = {};
  if (found !== undefined) {
    const parsed = parseConfig(found.text, found.file);
    if (!parsed.ok) return parsed;
    fromFile = parsed.value;
  }
  const env = configFromEnv((name) => host.env(name));
  if (!env.ok) return env;
  const file = fromFile as Pick<Config, 'network' | 'trust'>;
  return ok({
    settings: {
      ...mergeSettings(fromFile, env.value),
      acceptEnv: env.value.network?.accept ?? [],
      acceptProject: file.network?.accept ?? [],
      acceptFile: found?.file,
      trustEnv: env.value.trust?.default,
      trustProject: file.trust?.default,
    },
    root: found?.dir ?? cwd,
    config: found?.file,
  });
}

/** A missing default deck is most often an empty folder, so the hint points at `new`. */
function withNewHint(errors: readonly Problem[], deck: string, explicit: boolean): Problem[] {
  return errors.map((p, i) =>
    i === 0 && !explicit && p.code === 'E_FS_NOT_FOUND' && p.message.includes(`"${deck}"`)
      ? { ...p, fix: `${p.fix ?? ''} ${ui('newHint')}`.trim() }
      : p,
  );
}

const envOn = (v: string | undefined): boolean => v !== undefined && TRUE.has(v);
const envOff = (v: string | undefined): boolean => v !== undefined && FALSE.has(v);

interface RunFormat extends Format {
  readonly look: LookFlags;
}

function formatFor(argv: readonly string[], host: Host): RunFormat {
  const colorFlag = argv.includes('--no-color')
    ? false
    : argv.includes('--color')
      ? true
      : undefined;
  const json = argv.includes('--json') || envOn(host.env('PNYX_JSON'));
  return {
    json,
    pretty: argv.includes('--pretty'),
    color: colorFlag ?? host.color,
    look: {
      json,
      quiet: argv.includes('--quiet') || argv.includes('-q'),
      color: colorFlag,
      ascii: argv.includes('--ascii'),
      noAnimation: argv.includes('--no-animation'),
      noBanner: argv.includes('--no-banner'),
    },
  };
}

/** Version, help and the home screen need no settings, deps or handler. */
function answerPlain(
  action: Exclude<Parsed, { kind: 'run' }>,
  host: Host,
  term: Term,
  fmt: Format,
): number | Promise<number> {
  if (action.kind === 'version') {
    const data = { version: host.version };
    host.stdout(
      fmt.json ? jsonSuccess('version', { data, lines: [] }, fmt.pretty) : `${host.version}\n`,
    );
    return CLI_DEFAULTS.exit.ok;
  }
  if (action.kind === 'help') {
    host.stdout(helpFor(action.command, host.version, helpLook(term)));
    return CLI_DEFAULTS.exit.ok;
  }
  return showHome(host, term, fmt.color);
}

interface Session {
  readonly host: Host;
  readonly term: Term;
  readonly fmt: Format;
  readonly def: CommandDef;
  readonly args: ParsedArgs;
  readonly settings: Settings;
  readonly root: string;
  readonly cwd: string;
  readonly config: string | undefined;
}

/** The services and flag accessors one command handler works with. */
function buildContext(s: Session, state: { announced: boolean }): CommandContext {
  const { host, term, fmt, def, args, settings, root, cwd } = s;
  const base = host.createDeps(root, {
    write: (t) => {
      host.stderr(t);
    },
    color: fmt.color,
    quiet: args.values.quiet === true,
  });
  // No questions with --no-input or PNYX_INPUT=false. The system port already says no in CI and agent sessions.
  const noInput = args.values['no-input'] === true || envOff(host.env('PNYX_INPUT'));
  const values = noInput ? { ...args.values, 'no-input': true } : args.values;
  const deps = {
    ...base,
    // The renderer is the log port of a real process. Tests without a terminal port keep their fake.
    log: host.tty === undefined ? base.log : term.activity,
    system: noInput ? { ...base.system, interactive: () => false } : base.system,
    accept: acceptPort(args.values['accept-network'], settings),
    trust: trustPort(args.values.trust, settings),
    marking: createMarking({
      watermark: args.values['no-watermark'] === true ? false : settings.watermark,
    }),
  };
  return {
    command: def.name,
    args,
    settings,
    deps,
    json: fmt.json,
    signal: host.signal,
    cwd,
    configFile: s.config,
    version: host.version,
    color: fmt.color,
    announce: (out) => {
      state.announced = true;
      term.activity.settle();
      printSuccess(term, def.name, fmt, out, 0);
    },
    term,
    banner: async (hint) => {
      await term.banner.show(hint, deps.userState);
    },
    writeStdout: (data) => {
      if (typeof data === 'string') host.stdout(data);
      else host.stdoutBytes(data);
    },
    rel(arg): Res<string | undefined> {
      if (arg === undefined) return ok(undefined);
      const rel = relativeToRoot(host.pathApi, root, cwd, arg);
      return rel === undefined ? failWith('E_FS_OUTSIDE_ROOT', { path: arg, root }) : ok(rel);
    },
    flag: (name) => values[name] === true,
    str: (name) => (typeof values[name] === 'string' ? values[name] : undefined),
    list: (name) => {
      const v = values[name];
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    },
    arg: (index) => args.positionals[index],
    req: (index) => args.positionals[index] ?? '',
  };
}

/** Runs one command line and returns the exit code. Never throws for expected failures. */
export async function run(argv: readonly string[], host: Host): Promise<number> {
  const started = host.now();
  const fmt = formatFor(argv, host);
  const term = createTerm(host, fmt.look, agentSessionOf((n) => host.env(n)) !== undefined);
  const parsed = parseCommandLine(argv);
  if (!parsed.ok) {
    printFailure(term, APP_DEFAULTS.bin, fmt, parsed.error);
    return exitCodeFor(parsed.error);
  }
  const action = parsed.value;
  if (action.kind !== 'run') return answerPlain(action, host, term, fmt);
  const { def, args } = action;
  const fail_ = (errors: readonly Problem[]): number => {
    term.activity.stop();
    printFailure(term, def.name, fmt, errors);
    return exitCodeFor(errors);
  };
  const cwdFlag = args.values.cwd;
  const cwd = typeof cwdFlag === 'string' ? host.pathApi.resolve(host.cwd, cwdFlag) : host.cwd;
  if (typeof cwdFlag === 'string' && !(await host.isDirectory(cwd)))
    return fail_([cliProblem('E_CLI_CWD_NOT_FOUND', { path: cwdFlag })]);
  const trustFlag = checkTrustFlag(args.values.trust, (n) => host.env(n));
  if (!trustFlag.ok) return fail_(trustFlag.error);
  const resolved = await settingsFor(host, cwd, args);
  if (!resolved.ok) return fail_(resolved.error);
  const { settings, root, config } = resolved.value;
  const state = { announced: false };
  const ctx = buildContext({ host, term, fmt, def, args, settings, root, cwd, config }, state);
  const handler = HANDLERS[def.name];
  if (handler === undefined)
    return fail_([cliProblem('E_CLI_USAGE_UNKNOWN_COMMAND', { name: def.name, did: '' })]);
  const result = await handler(ctx);
  const ms = term.activity.stop();
  const code = !result.ok
    ? fail_(withNewHint(result.error, settings.deck, args.positionals.length > 0))
    : (printAfter(term, state.announced, def.name, fmt, result.value, ms),
      result.value.exit ?? CLI_DEFAULTS.exit.ok);
  if (debugOn(argv, (n) => host.env(n)))
    host.stderr(`${ui('verboseTime', { ms: host.now() - started })}\n`);
  return code;
}

function printAfter(
  term: Term,
  announced: boolean,
  name: string,
  fmt: Format,
  out: Output,
  ms: number,
): void {
  if (!announced) printSuccess(term, name, fmt, out, ms);
}

/** Bold headings on a terminal with colour. */
function helpLook(term: Term): { head: (text: string) => string } {
  return { head: (text) => (term.caps.out.tty ? term.out.s.bold(text) : text) };
}
