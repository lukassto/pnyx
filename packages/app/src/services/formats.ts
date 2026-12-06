// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, fail, ok, parseDeck, serializeDeck } from '@pnyx/core';
import { parse as parseYaml, stringify } from 'yaml';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { APP_DEFAULTS } from '../config/defaults';

const F = APP_DEFAULTS.files;

type Data = Record<string, unknown>;
type Step = (data: Data) => Data;

export interface FormatDef {
  readonly id: 'deck' | 'config' | 'theme' | 'template' | 'layout' | 'marks' | 'file';
  readonly label: string;
  readonly current: number;
  /** The key that holds the version in the file. */
  readonly key: string;
  readonly kind: 'deck' | 'yaml' | 'json';
  /** Steps from version N to N + 1 for the files that are not decks. Pure, never mutate. */
  readonly steps: Readonly<Record<number, Step>>;
  matches(path: string): boolean;
}

const name = (path: string): string => path.split('/').pop() ?? path;

/**
 * Every file type with a format version, independent of the package version. The table is the
 * source of the compatibility reference. Decks use the steps of `@pnyx/core`.
 */
export const FORMATS: readonly FormatDef[] = [
  {
    id: 'deck',
    label: F.deck,
    current: DEFAULTS.deck.schemaVersion,
    key: 'schemaVersion',
    kind: 'deck',
    steps: {},
    matches: (p) => name(p) === F.deck,
  },
  {
    id: 'config',
    label: F.config,
    current: 1,
    key: 'version',
    kind: 'yaml',
    steps: {},
    matches: (p) => name(p) === F.config,
  },
  ...(['theme', 'template', 'layout'] as const).map((id): FormatDef => ({
    id,
    label: `${id}.pnyx`,
    current: 1,
    key: 'v',
    kind: 'yaml',
    steps: {},
    matches: (p) => name(p) === `${id}.pnyx`,
  })),
  {
    id: 'marks',
    label: '<deck>.marks.pnyx',
    current: 1,
    key: 'v',
    kind: 'json',
    steps: {},
    matches: (p) => name(p).endsWith('.marks.pnyx'),
  },
  {
    id: 'file',
    label: '*.pnyx (batch, settings, named themes)',
    current: 1,
    key: 'v',
    kind: 'json',
    steps: {},
    matches: (p) =>
      name(p).endsWith('.pnyx') &&
      !name(p).endsWith('.marks.pnyx') &&
      ![F.session, F.theme, F.templateManifest, F.layoutDef].map(name).includes(name(p)),
  },
];

/** The format of a file by its name, from the given table or the built-in one. */
export const formatOf = (
  path: string,
  formats: readonly FormatDef[] = FORMATS,
): FormatDef | undefined => formats.find((f) => f.matches(path));

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

function dataOf(text: string, def: FormatDef): Data | undefined {
  try {
    // JSON is YAML, so one parser reads every file with a version.
    const raw: unknown = parseYaml(def.kind === 'deck' ? (FRONT.exec(text)?.[1] ?? '') : text);
    return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? (raw as Data)
      : undefined;
  } catch {
    return undefined;
  }
}

/** The version a file declares. A file without the key is on the current version. */
export function versionOf(text: string, def: FormatDef): Res<number> {
  const data = dataOf(text, def);
  if (data === undefined)
    return failWith('E_CLI_MIGRATE_FAILED', { file: def.label, detail: 'not readable' });
  const declared = data[def.key];
  if (declared === undefined) return ok(def.current);
  return typeof declared === 'number' && Number.isInteger(declared) && declared >= 1
    ? ok(declared)
    : failWith('E_CLI_MIGRATE_FAILED', {
        file: def.label,
        detail: `${def.key} is not a whole number`,
      });
}

/** The file text upgraded to the current format, or the same text when it already is. */
export function upgradeText(text: string, def: FormatDef, file: string): Res<string> {
  const version = versionOf(text, def);
  if (!version.ok) return version;
  if (version.value > def.current)
    return failWith('E_CLI_FORMAT_NEWER', {
      file,
      format: def.label,
      found: version.value,
      supported: def.current,
    });
  if (version.value === def.current) return ok(text);
  if (def.kind === 'deck') {
    const parsed = parseDeck(text);
    if (!parsed.ok) return fail(parsed.error);
    return ok(serializeDeck(parsed.value.deck));
  }
  let data = dataOf(text, def) ?? {};
  for (let v = version.value; v < def.current; v += 1) data = def.steps[v]?.(data) ?? data;
  data = { ...data, [def.key]: def.current };
  return ok(def.kind === 'json' ? `${JSON.stringify(data, null, 2)}\n` : stringify(data));
}
