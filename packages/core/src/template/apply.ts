// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import { DEFAULTS } from '../config/defaults';
import { parseDeck } from '../parse/parse-deck';
import type { ParsedDeck } from '../parse/parse-deck';
import { fail } from '../result';
import type { Result } from '../result';
import type { Template, TemplateVariable } from '../schema/template';
import { hasHiddenChars, hasLineBreak, hasTab } from '../text/chars';
import { isSafeUrl } from '../text/url';

const PLACEHOLDER = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;

function invalidReason(variable: TemplateVariable, value: string): string | undefined {
  const max = variable.maxLength ?? DEFAULTS.text.templateValue;
  if (value.length > max) return `longer than ${max} characters`;
  if (hasHiddenChars(value) || hasTab(value)) return 'contains control or invisible characters';
  if (variable.type !== 'multiline' && hasLineBreak(value)) return 'must be one line';
  if (variable.type === 'multiline' && value.includes('\r')) return 'contains a carriage return';
  if (variable.type === 'url' && !isSafeUrl(value))
    return 'is not an https, mailto or relative URL';
  return undefined;
}

/** Final values per variable, or the issues that stop the template. Unknown inputs are rejected, not ignored. */
export function resolveVariables(
  template: Template,
  given: Readonly<Record<string, string>>,
): Result<Record<string, string>> {
  const issues: Issue[] = [];
  const values: Record<string, string> = {};
  const declared = new Set(template.variables.map((variable) => variable.key));
  for (const name of Object.keys(given)) {
    if (!declared.has(name))
      issues.push(errorIssue('E_TEMPLATE_VAR_UNKNOWN', { name }, { path: `variables.${name}` }));
  }
  for (const variable of template.variables) {
    const value = given[variable.key] ?? variable.default;
    const where = { path: `variables.${variable.key}` };
    if (value === undefined || value === '') {
      if (variable.required ?? true)
        issues.push(errorIssue('E_TEMPLATE_VAR_MISSING', { name: variable.key }, where));
      values[variable.key] = '';
      continue;
    }
    const reason = invalidReason(variable, value);
    if (reason !== undefined)
      issues.push(
        errorIssue('E_TEMPLATE_VALUE_INVALID', { name: variable.key, detail: reason }, where),
      );
    values[variable.key] = value;
  }
  return issues.length > 0 ? fail(issues) : { ok: true, value: values };
}

/**
 * Fills `{{name}}` placeholders in a template deck. There are no loops, conditions or expressions.
 * Substitution happens on parsed text values, once, so a value can never add YAML structure, slides
 * or further placeholders. The resulting deck is validated like any other deck.
 */
export function instantiateTemplate(
  template: Template,
  deckSource: string,
  given: Readonly<Record<string, string>>,
): Result<ParsedDeck> {
  const names = [...deckSource.matchAll(PLACEHOLDER)].map((match) => match[1] ?? '');
  if (names.length > DEFAULTS.template.maxPlaceholders) {
    return fail([
      errorIssue('E_TEMPLATE_TOO_MANY', {
        count: names.length,
        max: DEFAULTS.template.maxPlaceholders,
      }),
    ]);
  }
  const declared = new Set(template.variables.map((variable) => variable.key));
  const unknown = [...new Set(names)].filter((name) => !declared.has(name));
  const values = resolveVariables(template, given);
  const issues = [
    ...unknown.map((name) =>
      errorIssue('E_TEMPLATE_VAR_UNKNOWN', { name }, { path: `placeholders.${name}` }),
    ),
    ...(values.ok ? [] : values.error),
  ];
  if (issues.length > 0 || !values.ok) return fail(issues);
  const filled = values.value;
  return parseDeck(deckSource, {
    mapText: (text) => text.replace(PLACEHOLDER, (_whole, name: string) => filled[name] ?? ''),
  });
}
