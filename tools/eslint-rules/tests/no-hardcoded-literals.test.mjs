// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import rule from '../no-hardcoded-literals.mjs';
import { tester } from './tester.mjs';

const kind = (code, name, options = []) => ({
  code,
  options,
  errors: [{ messageId: 'literal', data: { kind: name } }],
});
const allow = [{ allow: ['http://www.w3.org/'] }];

tester.run('no-hardcoded-literals', rule, {
  valid: [
    "const a = 'hello';",
    "const a = 'item #12 of 30';",
    "const a = '#main-section';",
    "const a = 'v1.2.3';",
    "const a = '12:30';",
    { code: "const a = 'http://www.w3.org/2000/svg';", options: allow },
    'const a = `${host}:${port}`;',
    "const a = 'color:var(--pnx-ink);background:transparent';",
    "const a = 'box-shadow:0 1px 2px color-mix(in srgb,var(--pnx-shade) 8%,transparent)';",
    "const a = 'oklch(var(--tone) / .5)';",
    'const a = \'font-family:Georgia,serif;content:"red"\';',
    "const a = 'No color: choose one';",
  ],
  invalid: [
    kind("const a = '#2dd4bf';", 'hex colour'),
    kind("const a = 'color:#fff;';", 'hex colour'),
    kind("const a = 'box-shadow:0 1px rgb(0 0 0 / .4)';", 'colour function'),
    kind('const a = `background:oklch(0.6 0.2 340)`;', 'colour function'),
    kind("const a = 'color:white';", 'named colour'),
    kind("const a = 'border:1px solid color-mix(in srgb,red 40%,transparent)';", 'named colour'),
    kind("const a = '127.0.0.1';", 'IPv4 address'),
    kind("const a = 'localhost';", 'host name'),
    kind("const a = 'https://example.org/x';", 'URL'),
    kind("const a = 'host:4173';", 'port'),
    kind('const a = `color:#abc;`;', 'hex colour'),
    kind("const a = 'http://www.w3.org/x https://pnyx.dev';", 'URL', allow),
  ],
});
