// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import rule from '../no-history-comments.mjs';
import { tester } from './tester.mjs';

const bad = (code, word) => ({ code, errors: [{ messageId: 'history', data: { word } }] });

tester.run('no-history-comments', rule, {
  valid: [
    '// Splits the text at the first blank line.',
    '// The temporary folder is removed by the service.',
    '/** What was removed, as short texts. */ let a;',
    '// Kept for the old file format, history-ok: files from 0.x still exist.',
    'const legacyName = 1;',
  ],
  invalid: [
    bad('// This was previously a map.', 'previously'),
    bad('// The key is no longer used.', 'no longer'),
    bad('/* legacy shim */ let a;', 'legacy'),
    bad('// Temporary workaround until the parser lands.', 'Temporary workaround'),
    bad('// Fine for now.', 'for now'),
    bad('// Round one kept the pen as an object.', 'Round one'),
    bad('// packages/cli does not exist yet', 'does not exist yet'),
    bad('// the id was renamed', 'was renamed'),
    bad('// new: faster path', 'new:'),
  ],
});
