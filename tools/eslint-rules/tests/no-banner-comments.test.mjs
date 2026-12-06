// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import rule from '../no-banner-comments.mjs';
import { tester } from './tester.mjs';

const banner = (code) => ({ code, errors: [{ messageId: 'banner' }] });

tester.run('no-banner-comments', rule, {
  valid: [
    '// Clock',
    '// a - b is the offset',
    '/** Joins parts.\n * Second line. */ let a;',
    '// - a list item\n// - another',
    '// SPDX-License-Identifier: MIT',
  ],
  invalid: [
    banner('// ----------------------------------------'),
    banner('// ==== drawing ===='),
    banner('// ---- clock'),
    banner('// --- name ---'),
    banner('// ##### section'),
    banner('/**\n * Title\n * ****************\n */ let a;'),
    banner('// clock ------------------'),
  ],
});
