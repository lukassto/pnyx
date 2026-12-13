// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { cliFailWith } from '../problems';
import type { Res } from '@pnyx/app';
import { ok } from '@pnyx/core';
import type { Config } from './schema';
import { isTrustLevel } from './trust';

type Kind = 'string' | 'boolean' | 'port' | 'list' | 'trust';

/** Every `PNYX_*` variable. The CLI reference is generated from this list. */
export const ENV_VARS: readonly { name: string; kind: Kind; sets: string; summary: string }[] = [
  { name: 'PNYX_DECK', kind: 'string', sets: 'deck', summary: 'Deck file path.' },
  { name: 'PNYX_OUTPUT', kind: 'string', sets: 'output', summary: 'Build output folder.' },
  { name: 'PNYX_THEME', kind: 'string', sets: 'theme', summary: 'Theme name or file.' },
  { name: 'PNYX_SINGLE_FILE', kind: 'boolean', sets: 'singleFile', summary: 'One-page build.' },
  {
    name: 'PNYX_LINT',
    kind: 'boolean',
    sets: 'lint',
    summary: 'Run the lint. Set false to skip it.',
  },
  { name: 'PNYX_PORT', kind: 'port', sets: 'serve.port', summary: 'Port of dev and serve.' },
  {
    name: 'PNYX_WATERMARK',
    kind: 'boolean',
    sets: 'watermark',
    summary: 'Draw the pnyx mark. Set false to leave it out.',
  },
  {
    name: 'PNYX_ACCEPT_NETWORK',
    kind: 'list',
    sets: 'network.accept',
    summary: 'Hosts a deck may load content from, separated by commas.',
  },
  {
    name: 'PNYX_TRUST',
    kind: 'trust',
    sets: 'trust.default',
    summary: 'Free mode: the trust level decks build at, and the most a deck may ask for.',
  },
  { name: 'PNYX_LAN', kind: 'boolean', sets: 'serve.lan', summary: 'Listen on the network.' },
];

/** A comma separated list without empty entries. */
const splitList = (raw: string): string[] =>
  raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '');

const TRUE = new Set(['1', 'true', 'yes', 'on']);
const FALSE = new Set(['0', 'false', 'no', 'off']);

function parse(kind: Kind, raw: string): string | boolean | number | string[] | undefined {
  if (kind === 'string') return raw;
  if (kind === 'list') return splitList(raw);
  if (kind === 'trust') return isTrustLevel(raw) ? raw : undefined;
  if (kind === 'boolean') return TRUE.has(raw) ? true : FALSE.has(raw) ? false : undefined;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 65_535 ? n : undefined;
}

const EXPECTED: Record<Kind, string> = {
  string: 'Use a non-empty text.',
  list: 'Use names separated by commas.',
  boolean: 'Use true or false.',
  port: 'Use a port number from 1 to 65535.',
  trust: 'Use strict, extended or custom.',
};

/** Environment values as a partial config. They sit between the config file and the flags. */
export function configFromEnv(read: (name: string) => string | undefined): Res<Config> {
  const out: Record<string, unknown> = {};
  for (const v of ENV_VARS) {
    const raw = read(v.name);
    if (raw === undefined || raw === '') continue;
    const value = parse(v.kind, raw);
    if (value === undefined)
      return cliFailWith('E_CLI_ENV_INVALID', {
        name: v.name,
        value: raw,
        expected: EXPECTED[v.kind],
      });
    const [head, tail] = v.sets.split('.') as [string, string | undefined];
    if (tail === undefined) out[head] = value;
    else out[head] = { ...(out[head] as object | undefined), [tail]: value };
  }
  return ok(out as Config);
}

/**
 * The hosts a command accepts: the flag when it is given, else the settings, where the
 * environment already sits over the config file. A flag may repeat and each value may be a list.
 */
export function acceptedHosts(flag: unknown, settings: readonly string[]): string[] {
  const items = Array.isArray(flag) ? flag : typeof flag === 'string' ? [flag] : [];
  const listed = items.flatMap((item) => (typeof item === 'string' ? splitList(item) : []));
  return listed.length > 0 ? listed : [...settings];
}
