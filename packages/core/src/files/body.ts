// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isAlias, parseDocument, stringify, visit } from 'yaml';

/** The parsed body of a `.pnyx` file, or why it could not be read. */
export type Body =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly detail: string; readonly json: boolean };

/**
 * Reads the text of a `.pnyx` file as YAML 1.2 with the core schema, so "no" and "on" stay
 * strings and JSON is read as it is written. Anchors, aliases and duplicate keys are refused:
 * a design file needs none of them and each is a way to hide or amplify content.
 */
export function parseBody(text: string): Body {
  const json = /^\s*[{[]/.test(text);
  const doc = parseDocument(text, {
    version: '1.2',
    schema: 'core',
    uniqueKeys: true,
    prettyErrors: false,
  });
  const first = doc.errors[0];
  if (first !== undefined)
    return { ok: false, detail: first.message.split('\n')[0] ?? first.message, json };
  let refused: string | undefined;
  visit(doc, {
    Alias: () => {
      refused = 'aliases are not allowed';
    },
    Node: (_key, node) => {
      if ('anchor' in node && node.anchor) refused = 'anchors are not allowed';
      if ('tag' in node && node.tag && !node.tag.startsWith('tag:yaml.org,2002:'))
        refused = 'custom tags are not allowed';
    },
  });
  if (refused !== undefined) return { ok: false, detail: refused, json };
  return isAlias(doc.contents)
    ? { ok: false, detail: 'aliases are not allowed', json }
    : { ok: true, value: doc.toJS() };
}

/** Canonical YAML for the design kinds: block style, no line folding, LF, final newline. */
export const stringifyYaml = (value: unknown): string =>
  stringify(value, { lineWidth: 0, schema: 'core', version: '1.2' });
