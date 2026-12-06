// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import rule from '../require-export-doc.mjs';
import { tester } from './tester.mjs';

const missing = (code, name, options) => ({
  code,
  options,
  errors: [{ messageId: 'missing', data: { name } }],
});
const names = [{ names: ['ok', 'Port'] }];

tester.run('require-export-doc', rule, {
  valid: [
    { code: '/** Says yes. */\nexport function ok() {}', options: names },
    { code: 'export function other() {}', options: names },
    { code: '// Contract.\nexport const ok = 1;', options: names },
    { code: '/** A port. */\nexport class Port {}', options: names },
    { code: 'export { ok } from "./ok";', options: names },
  ],
  invalid: [
    missing('export function ok() {}', 'ok', names),
    missing('export const ok = 1;', 'ok', names),
    missing('export class Port {}', 'Port', names),
    missing('export function any() {}', 'any', [{ all: true }]),
  ],
});
