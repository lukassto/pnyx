// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import rule from '../no-commented-code.mjs';
import { tester } from './tester.mjs';

const code = (text) => ({ code: text, errors: [{ messageId: 'code' }] });

tester.run('no-commented-code', rule, {
  valid: [
    '// Reads the file; the caller closes it.',
    '// Returns the first match (or null).',
    '// a, b',
    '// foo',
    '// eslint-disable-next-line no-console\nlet a;',
    '/// <reference lib="dom" />',
    '// The value x = 5 is the default.',
    '// SPDX-License-Identifier: MIT',
    '// see https://example.org/a;b',
    '/** Returns { ok: true } when the check passes. */ let a;',
  ],
  invalid: [
    code('// const a = load(path);'),
    code('// return value;'),
    code('// if (ready) {\n//   start();\n// }'),
    code('// import { x } from "./x";'),
    code('/* doIt(thing); */ let a;'),
    code('// const f = (x) => x + 1;'),
  ],
});
