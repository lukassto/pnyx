// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Rule } from './css-parse';
import { resolveVars } from './css-values';
import type { Vars } from './css-values';

/** All rules of the page and the custom properties they declare. */
export interface Sheet {
  readonly rules: readonly Rule[];
  readonly vars: Vars;
}

/** A value read from the sheet and the selector or property it came from. */
export interface Picked<T> {
  readonly value: T;
  readonly from: string;
}

/** The simple selectors of one compound, such as `section.title` giving `section` and `.title`. */
export type Tokens = readonly string[];

const ROOTS = new Set([':root', 'html', 'body', '*']);

/** The tokens of the last compound of each selector in a list. State and pseudo selectors are left out. */
export function compoundsOf(selector: string): Tokens[] {
  return selector
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part !== '' && !part.replaceAll(':root', '').includes(':'))
    .map((part) => {
      const last = part.split(/[\s>+~]+/).pop() ?? '';
      return last.match(/:root|[.#]?[\w-]+|\[[^\]]*\]|\*/g) ?? [];
    })
    .filter((tokens) => tokens.length > 0);
}

/** Builds the sheet. Variables of `:root`, `html`, `body` and `*` win over those of other rules. */
export function buildSheet(rules: readonly Rule[]): Sheet {
  const vars = new Map<string, string>();
  const roots = new Map<string, string>();
  for (const rule of rules) {
    const root = compoundsOf(rule.selector).some((tokens) => tokens.some((t) => ROOTS.has(t)));
    for (const decl of rule.decls)
      if (decl.prop.startsWith('--')) (root ? roots : vars).set(decl.prop, decl.value);
  }
  for (const [name, value] of roots) vars.set(name, value);
  return { rules, vars };
}

/** Whether a rule's selector list has a compound that the test accepts. */
const matches = (rule: Rule, test: (tokens: Tokens) => boolean): boolean =>
  compoundsOf(rule.selector).some(test);

/** The value of every declaration of the given properties in matching rules, in source order. */
export function pick(
  sheet: Sheet,
  test: (tokens: Tokens) => boolean,
  props: readonly string[],
): Picked<string>[] {
  const out: Picked<string>[] = [];
  for (const rule of sheet.rules) {
    if (!matches(rule, test)) continue;
    for (const decl of rule.decls) {
      if (!props.includes(decl.prop)) continue;
      const value = resolveVars(decl.value, sheet.vars);
      if (value !== undefined) out.push({ value, from: rule.selector.trim().slice(0, 60) });
    }
  }
  return out;
}

/** The last matching value, which is the one that wins in the cascade for equal specificity. */
export const pickLast = (
  sheet: Sheet,
  test: (tokens: Tokens) => boolean,
  props: readonly string[],
): Picked<string> | undefined => pick(sheet, test, props).at(-1);

/** A test that accepts a compound holding any of the given simple selectors. */
export const hasToken =
  (...names: string[]) =>
  (tokens: Tokens): boolean =>
    tokens.some((t) => names.includes(t));

/** A test that accepts a compound with a class or id that matches the pattern. */
export const hasName =
  (pattern: RegExp) =>
  (tokens: Tokens): boolean =>
    tokens.some((t) => /^[.#[]/.test(t) && pattern.test(t));
