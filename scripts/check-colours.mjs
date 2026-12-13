// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Fails when a stylesheet holds a literal colour outside the token files. Stylesheets use custom
// properties only. The colours of TypeScript strings are checked by `pnyx/no-hardcoded-literals`.
// Run: node scripts/check-colours.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stylesheetColours } from '../tools/eslint-rules/colour-literals.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
// Where stylesheets live. The e2e fixtures, the examples and the generated site output are not ours to police.
const ROOTS = ['packages', 'site/src'];
// builtin-templates holds theme packs for new projects: a theme pack carries its own colours.
const SKIP = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  'tests',
  'generated',
  'builtin-templates',
]);
// The token files: the only places a colour may be written. Each entry says why.
const TOKEN_FILES = new Map([
  [
    'packages/runtime/css/tokens.css',
    'generated from the `css.chrome` section of config/theme.yaml by scripts/generate-config.mjs',
  ],
  [
    'packages/runtime/css/ui-tokens.css',
    'generated from the `css.ui` section of config/theme.yaml by scripts/generate-config.mjs',
  ],
  ['site/src/styles/palette.css', 'the palette of the site, the one token file of its stylesheets'],
]);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (/\.(?:css|astro)$/.test(name)) yield path;
  }
}

/** The stylesheet text of a file: all of a CSS file, the `<style>` blocks of an Astro component. */
function styles(path, text) {
  if (path.endsWith('.css')) return text;
  return [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
}

const problems = [];
for (const base of ROOTS) {
  for (const path of walk(resolve(root, base))) {
    const rel = relative(root, path);
    if (TOKEN_FILES.has(rel)) continue;
    for (const hit of stylesheetColours(styles(path, readFileSync(path, 'utf8')))) {
      problems.push(`${rel}:${hit.line}: ${hit.kind} in "${hit.text.slice(0, 80)}"`);
    }
  }
}
if (problems.length > 0) {
  console.error(`colours: literal colours outside the token files\n  ${problems.join('\n  ')}`);
  console.error(`Use a token. The token files are: ${[...TOKEN_FILES.keys()].join(', ')}`);
  process.exit(1);
}
console.log(`colours: ok (${TOKEN_FILES.size} token files)`);
