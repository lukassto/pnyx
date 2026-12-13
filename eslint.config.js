// Code standards (size, comments, hardcoded values) are described in AGENTS.md, section "Code standards".
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { readFileSync } from 'node:fs';
import pnyx from './tools/eslint-rules/index.mjs';

// Layer rules from docs/agents and AGENTS.md:
//   core   -> nothing of ours, no fs, no DOM
//   runtime -> types from core only, browser globals allowed
//   render -> core, runtime
//   lint   -> core, render
//   app    -> core, render, and lint for a type only. Services use ports, the Node ports live in app/src/node
//   cli    -> core, render, app. Loads mcp by name at run time only
//   mcp    -> core, render, app
// Nothing imports cli except the bin wiring of the package itself.
const scope = '@pnyx';
// Names of the public entry points, from the exports contract.
const publicNames = [
  ...new Set(
    Object.values(
      JSON.parse(readFileSync(new URL('./contracts/exports.json', import.meta.url), 'utf8')),
    ).flat(),
  ),
];
const domOnlyGlobals = Object.keys(globals.browser).filter(
  (name) => !(name in globals.node) && !(name in globals.builtin),
);
const noDom = (where) =>
  domOnlyGlobals.map((name) => ({
    name,
    message: `${where} must not touch the DOM or browser APIs.`,
  }));
const layer = (message, ...groups) => ({ patterns: [{ group: groups.flat(), message }] });
// no-restricted-imports takes one options object, so several layer rules are merged into it.
const merge = (...rules) => ({ patterns: rules.flatMap((rule) => rule.patterns) });
const noDeepImports = layer(
  'Import other packages through their exports, never through their src folder.',
  `${scope}/*/src`,
  `${scope}/*/src/**`,
  '**/packages/*/src/**',
);
const pkg = (name) => [`${scope}/${name}`, `${scope}/${name}/*`, `**/packages/${name}/**`];
const fsModules = [
  'fs',
  'fs/*',
  'node:fs',
  'node:fs/*',
  'path',
  'node:path',
  'node:child_process',
  'child_process',
  'node:net',
  'node:http',
  'node:https',
  'node:os',
];

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      'packages/*/coverage',
      'reports',
      'node_modules',
      'packages/*/dist',
      'packages/*/build',
      'packages/runtime/src/generated',
      'site/dist',
      // Project scripts of the example decks run in the deck page, not in Node.
      'examples/**/scripts',
      'site/.astro',
      // Its `astro:content` types are generated into site/.astro by `astro sync`, absent in a fresh clone.
      'site/src/content.config.ts',
      'site/public/live',
      'site/public/demos',
      'examples/*/dist',
      // Browser scripts of the 3D journey template: not package source, no tsconfig.
      'examples/*/custom.js',
      'examples/*/scripts',
      'packages/app/builtin-templates',
      // Scripts of the template decks run in the page of a deck, not in Node, and are checked by the template tests.
      'examples/templates/**/scripts',
      'test-results',
      'playwright-report',
      '.github',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-warning-comments': [
        'error',
        { terms: ['todo', 'fixme', 'xxx', 'hack'], location: 'anywhere' },
      ],
      'spaced-comment': ['error', 'always', { markers: ['/'], exceptions: ['-', '*'] }],
      'no-restricted-syntax': [
        'error',
        { selector: 'Literal[value=/\\u2014/]', message: 'No em dashes.' },
        { selector: 'TemplateElement[value.raw=/\\u2014/]', message: 'No em dashes.' },
      ],
    },
  },
  {
    files: ['packages/core/src/**'],
    rules: {
      'no-restricted-globals': ['error', ...noDom('packages/core')],
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/core is the bottom layer: no other pnyx package.',
            `${scope}/*`,
            '**/packages/render/**',
            '**/packages/app/**',
            '**/packages/cli/**',
            '**/packages/mcp/**',
            '**/packages/lint/**',
          ),
          layer('packages/core is pure: no file system, process or network access.', ...fsModules),
        ),
      ],
    },
  },
  {
    files: ['packages/runtime/src/**'],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      // Hot loops index typed arrays that the loop bounds already check.
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/no-meaningless-void-operator': 'off',
      '@typescript-eslint/unbound-method': 'off',
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/runtime may import types from packages/core only and no other pnyx package.',
            ...pkg('render'),
            ...pkg('app'),
            ...pkg('cli'),
            ...pkg('mcp'),
            ...pkg('lint'),
          ),
          layer(
            'packages/runtime runs in the browser: no file system or process access.',
            ...fsModules,
          ),
        ),
      ],
    },
  },
  {
    // Feature detection for browser APIs that older browsers lack looks "unnecessary" to the type checker.
    files: [
      'packages/runtime/src/dom/**',
      'packages/runtime/src/deck/**',
      'packages/runtime/src/notes/**',
    ],
    rules: { '@typescript-eslint/no-unnecessary-condition': 'off' },
  },
  {
    files: ['packages/render/src/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/render may import packages/core and packages/runtime only.',
            ...pkg('app'),
            ...pkg('cli'),
            ...pkg('mcp'),
            ...pkg('lint'),
          ),
          layer('packages/render does no file system or process access.', ...fsModules),
        ),
      ],
    },
  },
  {
    files: ['packages/lint/src/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/lint may import packages/core and packages/render only.',
            ...pkg('app'),
            ...pkg('cli'),
            ...pkg('mcp'),
          ),
        ),
      ],
    },
  },
  {
    files: ['packages/app/src/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/app may import packages/core and packages/render only, and packages/lint as a type.',
            ...pkg('cli'),
            ...pkg('mcp'),
            ...pkg('runtime'),
          ),
          layer('packages/app has no protocol or terminal code.', '@modelcontextprotocol/*'),
        ),
      ],
    },
  },
  {
    // The services work through ports. Only the Node ports and the test fakes touch the machine.
    // node:path (posix paths), node:url (file URLs) and node:zlib (the zip writer) are pure helpers.
    files: ['packages/app/src/**'],
    ignores: ['packages/app/src/node/**', 'packages/app/src/testing/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'process', message: 'Services get the process through a port.' },
      ],
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/app may import packages/core and packages/render only, and packages/lint as a type.',
            ...pkg('cli'),
            ...pkg('mcp'),
            ...pkg('runtime'),
          ),
          layer(
            'Services use ports, never the Node modules for files, processes or sockets.',
            ...[
              'fs',
              'fs/*',
              'node:fs',
              'node:fs/*',
              'node:os',
              'node:process',
              'node:child_process',
              'child_process',
              'node:net',
              'node:http',
              'node:https',
              'node:readline',
              'node:readline/*',
              'readline',
              '**/node/**',
            ],
          ),
        ),
      ],
    },
  },
  {
    files: ['packages/cli/src/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/cli may import packages/core, render and app only. It loads packages/mcp by name at run time.',
            ...pkg('mcp'),
          ),
        ),
      ],
    },
  },
  {
    files: ['packages/mcp/src/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        merge(
          noDeepImports,
          layer(
            'packages/mcp may import core, render and app only. It never imports packages/cli.',
            ...pkg('cli'),
          ),
          layer(
            'packages/mcp does not import packages/lint or packages/runtime: the browser lint comes through the app services.',
            ...pkg('lint'),
            ...pkg('runtime'),
          ),
        ),
      ],
    },
  },
  {
    files: ['**/tests/**', '**/*.test.ts', '*.config.*', 'scripts/**', 'e2e/**'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/unbound-method': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
    },
  },
  {
    files: ['**/*.mjs', '*.config.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    // Raw line cap for source: every package, the repository scripts and the site. Generated data tables are exempt.
    files: [
      'packages/*/src/**/*.ts',
      'packages/*/scripts/**',
      'scripts/**',
      'site/src/**/*.ts',
      'site/scripts/**',
    ],
    ignores: [
      'packages/render/src/fonts/data/**',
      'packages/render/src/icons/data/**',
      'packages/runtime/src/generated/**',
    ],
    rules: { 'max-lines': ['error', { max: 300, skipBlankLines: false, skipComments: false }] },
  },
  {
    files: ['**/tests/**', '**/*.test.ts', 'e2e/**'],
    rules: { 'max-lines': ['error', { max: 450, skipBlankLines: false, skipComments: false }] },
  },
  {
    // Comments are code: no history or status stories, no dividers, no commented-out code.
    plugins: { pnyx },
    rules: {
      'pnyx/no-history-comments': 'error',
      'pnyx/no-banner-comments': 'error',
      'pnyx/no-commented-code': 'error',
    },
  },
  {
    // Nothing hardcoded: colours, hosts, URLs and ports come from config/*.yaml (through the generated
    // modules) and from the message modules.
    files: ['packages/*/src/**/*.ts', 'scripts/**', 'site/src/**/*.ts'],
    ignores: [
      // Generated data tables.
      'packages/render/src/fonts/data/**',
      'packages/render/src/icons/data/**',
      'packages/runtime/src/generated/**',
      // The generated config modules hold the values of config/*.yaml.
      '**/config/generated.ts',
      // Message catalogs.
      '**/messages/**',
      // Placeholder colours that the code highlighter swaps for token kinds. They never reach a page.
      'packages/render/src/shiki/**',
      // Test fakes, fixtures and repository metadata.
      'packages/app/src/testing/**',
      'scripts/shots/**',
      'scripts/package-meta.mjs',
      'scripts/demo-config.ts',
    ],
    plugins: { pnyx },
    rules: {
      'pnyx/no-hardcoded-literals': [
        'error',
        {
          // Identifiers that look like URLs: XML namespaces and the reserved example domains.
          allow: [
            'http://www.w3.org/',
            'http://schemas.openxmlformats.org/',
            'http://purl.org/',
            'https://example.com',
            'https://example.org',
          ],
        },
      ],
    },
  },
  {
    // Size of one function. A closure that shares state across many handlers may carry an
    // eslint-disable with the reason, a data table or a flat switch may too.
    files: [
      'packages/*/src/**/*.ts',
      'packages/*/scripts/**',
      'scripts/**',
      'site/src/**/*.ts',
      'site/scripts/**',
      'tools/**',
    ],
    ignores: [
      'packages/render/src/fonts/data/**',
      'packages/render/src/icons/data/**',
      'packages/runtime/src/generated/**',
    ],
    rules: {
      complexity: ['error', { max: 15 }],
      'max-lines-per-function': [
        'error',
        { max: 80, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
    },
  },
  {
    // The public surface and the ports state their contract in a leading comment.
    files: ['packages/*/src/**/*.ts'],
    ignores: [
      'packages/app/src/testing/**',
      'packages/render/src/fonts/data/**',
      'packages/render/src/icons/data/**',
      'packages/runtime/src/generated/**',
    ],
    plugins: { pnyx },
    rules: { 'pnyx/require-export-doc': ['error', { names: publicNames }] },
  },
  {
    files: ['packages/app/src/ports*.ts'],
    rules: { 'pnyx/require-export-doc': ['error', { all: true }] },
  },
);
