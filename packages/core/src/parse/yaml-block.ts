// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { LineCounter, isAlias, parseDocument, visit } from 'yaml';
import type { Document } from 'yaml';
import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';

type PathKey = string | number | symbol;

interface YamlBlock {
  value: Record<string, unknown>;
  /** Source line of a field path, or of the closest parent that exists. */
  lineOf: (path: readonly PathKey[]) => number | undefined;
}

/** The parsed block, or the issues that stopped it. */
export interface YamlOutcome {
  block?: YamlBlock;
  issues: Issue[];
}

type Where = (offset: number | undefined) => {
  path: string;
  slide?: number;
  line?: number;
};

/** Syntax errors, duplicate keys, aliases and anchors of a parsed document, as issues. */
function documentIssues(doc: Document, where: Where): Issue[] {
  const issues: Issue[] = [];
  for (const problem of [...doc.errors, ...doc.warnings]) {
    const detail = problem.message.split('\n')[0] ?? problem.message;
    const code =
      problem.code === 'DUPLICATE_KEY' ? 'E_SCHEMA_DUPLICATE_KEY' : 'E_PARSE_YAML_SYNTAX';
    issues.push(errorIssue(code, { detail, key: detail }, where(problem.pos[0])));
  }
  const refuse = (detail: string, offset: number | undefined): void => {
    issues.push(errorIssue('E_PARSE_YAML_SYNTAX', { detail }, where(offset)));
  };
  visit(doc, {
    Alias: (_key, node) => {
      refuse('aliases are not allowed', node.range?.[0]);
    },
    Node: (_key, node) => {
      if ('anchor' in node && node.anchor) refuse('anchors are not allowed', node.range?.[0]);
    },
  });
  return issues;
}

/** Maps a field path to a source line, falling back to the closest parent that exists. */
function lineLocator(doc: Document, lineAt: (offset: number) => number): YamlBlock['lineOf'] {
  return (path) => {
    for (let length = path.length; length >= 0; length -= 1) {
      const node: unknown = doc.getIn(path.slice(0, length) as (string | number)[], true);
      const range =
        node !== null && typeof node === 'object' && 'range' in node
          ? (node.range as number[] | null)
          : null;
      if (range && !isAlias(node)) return lineAt(range[0] ?? 0);
    }
    return undefined;
  };
}

/**
 * Parses a block body as YAML 1.2 with the core schema, so "no", "yes" and "on" stay strings.
 * Anchors and aliases, custom tags and duplicate keys are refused: none is needed for a deck
 * and each is a way to hide or amplify content.
 */
export function parseYamlBlock(
  body: string,
  firstLine: number,
  slide: number | undefined,
): YamlOutcome {
  const lineCounter = new LineCounter();
  const doc: Document = parseDocument(`${body}\n`, {
    version: '1.2',
    schema: 'core',
    uniqueKeys: true,
    lineCounter,
    prettyErrors: false,
  });
  const lineAt = (offset: number): number => lineCounter.linePos(offset).line + firstLine - 1;
  const where: Where = (offset) => ({
    path: '',
    ...(slide === undefined ? {} : { slide }),
    ...(offset === undefined ? {} : { line: lineAt(offset) }),
  });
  const issues = documentIssues(doc, where);
  if (issues.length > 0) return { issues };
  const value: unknown = doc.toJS();
  if (value === null || value === undefined)
    return { issues, block: { value: {}, lineOf: () => firstLine } };
  if (typeof value !== 'object' || Array.isArray(value))
    return { issues: [errorIssue('E_PARSE_BLOCK_NOT_MAPPING', { type: 'block' }, where(0))] };
  return {
    issues,
    block: { value: value as Record<string, unknown>, lineOf: lineLocator(doc, lineAt) },
  };
}
