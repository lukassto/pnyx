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
  planRun: '  {label}  {command}',
  planPrint: '  {label}  not run ({reason}), print it with: pnyx mcp config {id}',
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
  statusShim:
    'not run: this agent is a Windows batch shim and pnyx does not start it. Run this in your own terminal: {detail}',
  resultLine: '{mark} {label}: {status}',
  checkHead: 'Check',
  serverOk: 'pass  the MCP server starts and lists {tools} tools',
  serverFail: 'fail  {detail}',
  serverStart: 'the MCP server could not be started',
  serverInitialize: 'the MCP server did not answer initialize',
  serverTools: 'the MCP server did not list its tools',
  serverCount: 'the MCP server lists {tools} tools, expected {expected}',
  serverFix:
    'fix: run `npx -y @pnyx/cli mcp` in a terminal, it should wait for input. Check `node --version`: Node 22.14 or newer.',
  regYes: 'pass  {label} lists pnyx',
  regNo: 'fail  {label} does not list pnyx',
  regNoFix: 'fix: run pnyx init --agent {id} again, or add it by hand: pnyx mcp config {id}',
  regShim: 'info  {label} is a Windows batch shim, so pnyx cannot run it: cannot run, shim',
  regUnknown: 'info  {label} has no list command, so registration cannot be confirmed',
  skillHint:
    'Skills are not installed by init. To add the pnyx skill, copy skills/pnyx into the skill folder of your agent, see docs/how-to/use-with-agents.md.',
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
