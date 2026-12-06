// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// The generators of every supported client and the lookup by id. Pure, no file access.
import * as a from './generators-a';
import * as b from './generators-b';
import * as c from './generators-c';
import * as d from './generators-d';
import { CLIENT_META } from './meta';
import { serverSpec } from './spec';
import type { ClientConfig, Generator, ServerSpec } from './types';

const GENERATORS: Readonly<Record<string, Generator>> = {
  'claude-code': a.claudeCode,
  'claude-desktop': a.claudeDesktop,
  codex: a.codex,
  vscode: a.vscode,
  cursor: a.cursor,
  windsurf: b.windsurf,
  zed: b.zed,
  gemini: b.gemini,
  hermes: b.hermes,
  cline: c.cline,
  continue: c.continueDev,
  goose: c.goose,
  opencode: c.opencode,
  jetbrains: c.jetbrains,
  'copilot-cli': d.copilotCli,
  amp: d.amp,
  crush: d.crush,
  qwen: d.qwen,
  droid: d.droid,
  kimi: d.kimi,
  roo: d.roo,
  generic: d.generic,
};

export const CLIENT_IDS: readonly string[] = CLIENT_META.map((m) => m.id);

export const listClients = (): readonly { id: string; label: string }[] =>
  CLIENT_META.map(({ id, label }) => ({ id, label }));

/** Other names a client id is accepted under. */
const ALIASES: Readonly<Record<string, string>> = { any: 'generic' };

/** The config of one client for a server, or `undefined` for an unknown id. */
export function clientConfig(
  name: string,
  spec: ServerSpec = serverSpec(),
): ClientConfig | undefined {
  const id = ALIASES[name] ?? name;
  const meta = CLIENT_META.find((m) => m.id === id);
  const generate = GENERATORS[id];
  return meta === undefined || generate === undefined
    ? undefined
    : { ...meta, snippets: generate(spec) };
}
