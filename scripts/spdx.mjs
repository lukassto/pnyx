// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
//
// Puts an SPDX header into the source files we own, and checks that it is there.
//   node scripts/spdx.mjs --check            fails when an owned file lacks the header
//   node scripts/spdx.mjs --write [dir ...]  adds the header, only under the given dirs (default: all owned)
// A header gives identification and evidence of copying. It does not prevent anything.
// Files without a header are still covered by REUSE.toml, which this script also checks.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const TEXT = '2026 Lukas Stoll';
const ID = 'MIT';
// Source files we own. Vendored and generated files are covered by REUSE.toml annotations.
const OWNED = ['packages/*/src', 'packages/*/scripts', 'scripts', 'tools/eslint-rules'];
const SKIP = [
  '/src/fonts/data/',
  '/src/icons/data/',
  '/src/generated/',
  '/node_modules/',
  '/dist/',
  '/build/',
];
const STYLE = { '.ts': '//', '.mjs': '//', '.js': '//', '.py': '#' };
const header = (c) => `${c} SPDX-FileCopyrightText: ${TEXT}\n${c} SPDX-License-Identifier: ${ID}\n`;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (SKIP.some((s) => `${path}/`.includes(s))) continue;
    if (statSync(path).isDirectory()) walk(path, out);
    else if (STYLE[name.slice(name.lastIndexOf('.'))] !== undefined) out.push(path);
  }
  return out;
}

function owned() {
  const dirs = [];
  for (const pattern of OWNED) {
    if (!pattern.includes('*')) dirs.push(join(ROOT, pattern));
    else
      for (const pkg of readdirSync(join(ROOT, 'packages')))
        dirs.push(join(ROOT, pattern.replace('*', pkg)));
  }
  return dirs.filter((d) => {
    try {
      return statSync(d).isDirectory();
    } catch {
      return false;
    }
  });
}

const has = (text) => text.slice(0, 600).includes('SPDX-License-Identifier:');
const [mode, ...only] = process.argv.slice(2);
const files = owned()
  .filter((d) => {
    const rel = relative(ROOT, d);
    return only.length === 0 || only.some((o) => rel.startsWith(o));
  })
  .flatMap((d) => walk(d));
const missing = [];
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (has(text)) continue;
  if (mode === '--write') {
    const shebang = text.startsWith('#!') ? text.slice(0, text.indexOf('\n') + 1) : '';
    const c = STYLE[file.slice(file.lastIndexOf('.'))];
    writeFileSync(
      file,
      shebang +
        header(c) +
        (text.startsWith('//') || text.startsWith('#') ? '' : '\n') +
        text.slice(shebang.length),
    );
  } else missing.push(relative(ROOT, file));
}
const reuse = readFileSync(join(ROOT, 'REUSE.toml'), 'utf8');
if (!reuse.includes(`SPDX-License-Identifier = "${ID}"`))
  missing.push('REUSE.toml (default annotation)');
if (mode === '--write') console.log(`spdx: wrote headers under ${files.length} files checked`);
else if (missing.length > 0) {
  console.error(
    `spdx: ${missing.length} file(s) without a header. Run: node scripts/spdx.mjs --write\n${missing.slice(0, 30).join('\n')}`,
  );
  process.exit(1);
} else
  console.log(`spdx: ${files.length} owned source files carry the header, REUSE.toml is in place.`);
