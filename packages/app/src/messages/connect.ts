// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from './fill';
import type { Params } from './fill';

/** Every line of `pnyx init` (connecting agents) and of the agent checks of the doctor. */
const CONNECT = {
  foundHead: 'Found {count} on this machine:',
  foundNone:
    'No supported agent found on PATH. Install one and run pnyx init again, or use `pnyx mcp config generic` for any other client.',
  missing: '{id} was not found on PATH.',
  planRun: '  {label}  `{command}`',
  planPrint: '  {label}  not run ({reason}), print it with: pnyx mcp config {id}',
  planWrite: '  {label}  edit {file}, a backup copy is kept',
  planWriteCurrent: '  {label}  {file} already holds the entry, nothing to change',
  planDiff: '      {line}',
  planWriteFailed: '  {label}  not edited: {detail}',
  noteGlobal: 'pnyx {version} is on PATH, so the agents start `pnyx mcp`.',
  noteMismatch:
    'pnyx on PATH reports "{found}", this is {version}, so the agents start it with `npx -y`.',
  noteNpx:
    'The agents start pnyx with `npx -y`, which checks the npm registry on every start and is slow. For a fast start run `npm install --global @pnyx/cli`, then `pnyx init` again.',
  reasonUndocumented: 'no add command is documented',
  reasonUnverified: 'its add command is not verified',
  reasonInteractive: 'its add command asks questions',
  removeByHand: 'no remove command is documented',
  dryRun: 'Dry run: nothing was changed.',
  statusConnected: 'connected',
  statusAlready: 'already connected',
  statusRemoved: 'disconnected',
  statusAbsent: 'was not connected',
  statusFailed: 'failed: {detail}',
  statusPrinted: 'not run, see above',
  statusWritten: 'entry written to {file}, backup {backup}',
  statusWrittenNew: 'entry written to {file}, a new file',
  statusShim:
    'not run: this agent is a Windows batch shim and pnyx does not start it. Run this in your own terminal: `{detail}`',
  resultLine: '{mark} {label}: {status}',
  checkHead: 'Check',
  serverOk: 'pass  the MCP server of this install starts and lists {tools} tools',
  registeredOk: 'pass  the registered command `{command}` starts and lists {tools} tools',
  registeredFail:
    'fail  the registered command `{command}` did not work as an MCP server: {detail}',
  registeredFix:
    'fix: run `{command}` in a terminal, it should wait for input, then run pnyx init again.',
  registeredSkip:
    'info  the registered command `{command}` could not be started from here, so it was not run',
  notVerified:
    'info  not verified with the agent: pnyx cannot look inside a running agent. Load the server as shown at the end, then ask the agent to list its MCP tools.',
  serverFail: 'fail  {detail}',
  serverStart: 'the MCP server could not be started',
  serverInitialize: 'the MCP server did not answer initialize',
  serverTools: 'the MCP server did not list its tools',
  serverCount: 'the MCP server lists {tools} tools, expected {expected}',
  serverFix:
    'fix: run `npx -y @pnyx/cli mcp` in a terminal, it should wait for input. Check `node --version`: Node 22.14 or newer.',
  regYes: 'pass  {label}: entry present, its own list command shows pnyx',
  regFile:
    'info  {label}: entry present in {file}, not verified with the agent (it has no list command)',
  regNo: 'fail  {label} does not list pnyx',
  regNoFix: 'fix: run pnyx init --agent {id} again, or add it by hand: pnyx mcp config {id}',
  regShim: 'info  {label} is a Windows batch shim, so pnyx cannot run it: cannot run, shim',
  regUnknown: 'info  {label}: not verified with the agent, it has no list command',
  skillHint:
    'The pnyx skill is not installed yet. Install it with `pnyx skill install --agent <id>`, or run pnyx init with --skill.',
  skillOffer: 'Install the pnyx skill for {labels} (copies files into their user skill folders)?',
  skillDone: '+ {label}: skill installed in {path}',
  skillCurrent: '+ {label}: skill already current in {path}',
  skillNone: '- {label}: no user skill folder is known, see docs/how-to/use-with-agents.md',
  skillFailed: 'x {label}: skill not installed: {detail}',
  browserOffer:
    'Install the browser for render and lint now? This runs npm to install playwright-core globally and downloads Chromium, about 150 MB, into your Playwright cache. Nothing else is installed.',
  browserDone: '+ browser installed: playwright-core and Chromium',
  browserFailed: 'x browser not installed: {detail}',
  browserManual:
    '- browser not installed here. Run `pnyx doctor` for the commands, or install pnyx globally (`npm install --global @pnyx/cli`) and run `pnyx init --with-browser`.',
  reloadHead: 'Load pnyx in your agents:',
  reloadCommand: '  {label}: in a running session run `{command}`, or start a new session',
  reloadNew: '  {label}: start a new session, it reads its MCP servers at start',
  confirmConnect: 'Connect pnyx to these {count} agents?',
  confirmRemove: 'Disconnect pnyx from these {count} agents?',
  doctorNone: 'no supported agent on PATH',
  doctorConnected: '{labels}',
  doctorNotConnected: '{labels} not connected',
  doctorNotConnectedFix: 'Run `pnyx init` to connect them.',
  doctorShim: '{labels}: cannot run, shim (a Windows batch file, pnyx does not start it)',
  doctorUnknown: '{labels}: registration cannot be confirmed',
} as const;

export type ConnectKey = keyof typeof CONNECT;

/** The connect catalog text for a key, with its placeholders filled. */
export const conn = (key: ConnectKey, params?: Params): string => fill(CONNECT[key], params);
