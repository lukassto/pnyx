// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const BARE_KEY = /^[A-Za-z0-9_-]+$/;
const key = (name: string): string => (BARE_KEY.test(name) ? name : JSON.stringify(name));

export const json = (value: unknown): string => JSON.stringify(value, null, 2);

/** Quotes one shell word with single quotes when it needs them. */
function shellWord(word: string): string {
  return /^[A-Za-z0-9_@%+=:,./-]+$/.test(word) ? word : `'${word.replace(/'/g, `'\\''`)}'`;
}

export const shellLine = (words: readonly string[]): string => words.map(shellWord).join(' ');

type Scalar = string | number | boolean;
type Tree = Scalar | readonly Tree[] | TreeMap;
// A recursive alias cannot be written with Record, so the index signature stays.

export interface TreeMap {
  readonly [name: string]: Tree;
}

const isScalar = (v: Tree): v is Scalar => typeof v !== 'object';
const isList = (v: Tree): v is readonly Tree[] => Array.isArray(v);

/** Block YAML for the small trees client configs need. Strings are double quoted JSON strings. */
export function yaml(tree: TreeMap, indent = 0): string {
  const pad = ' '.repeat(indent);
  const lines: string[] = [];
  for (const [name, value] of Object.entries(tree)) {
    if (isScalar(value)) lines.push(`${pad}${key(name)}: ${JSON.stringify(value)}`);
    else if (isList(value) && value.every(isScalar))
      lines.push(`${pad}${key(name)}: [${value.map((v) => JSON.stringify(v)).join(', ')}]`);
    else if (isList(value)) {
      lines.push(`${pad}${key(name)}:`);
      for (const item of value) {
        if (isScalar(item) || isList(item)) lines.push(`${pad}  - ${JSON.stringify(item)}`);
        else {
          const body = yaml(item, indent + 4).split('\n');
          lines.push(`${pad}  - ${(body[0] ?? '').trimStart()}`, ...body.slice(1));
        }
      }
    } else if (Object.keys(value).length === 0) lines.push(`${pad}${key(name)}: {}`);
    else lines.push(`${pad}${key(name)}:`, yaml(value, indent + 2));
  }
  return lines.join('\n');
}

/** One TOML table. Nested objects become sub-tables, strings are basic strings. */
export function toml(path: string, tree: TreeMap): string {
  const head = [`[${path}]`];
  const rest: string[] = [];
  for (const [name, value] of Object.entries(tree)) {
    if (isScalar(value)) head.push(`${key(name)} = ${JSON.stringify(value)}`);
    else if (isList(value))
      head.push(`${key(name)} = [${value.map((v) => JSON.stringify(v)).join(', ')}]`);
    else if (Object.keys(value).length > 0) rest.push(toml(`${path}.${key(name)}`, value));
  }
  return [head.join('\n'), ...rest].join('\n\n');
}
