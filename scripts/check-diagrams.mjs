// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Checks every ```mermaid block of the tracked Markdown: the source parses with Mermaid in headless
// Chromium, it stays small (nodes, characters) and a description paragraph follows it. Skips with a
// message when Playwright, Chromium or Mermaid is not installed. Not part of CI: the docs job installs
// none of them. Run it by hand after changing a diagram: pnpm docs:diagrams
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { openMermaid } from './diagrams-browser.mjs';
import { blockProblems, extractMermaid } from './diagrams-lib.mjs';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.astro', 'coverage', 'LICENSES']);

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(path, out);
    } else if (name.endsWith('.md')) out.push(path);
  }
  return out;
}

/** Tracked Markdown files (git), or every Markdown file outside the generated folders. */
function markdownFiles() {
  try {
    const list = execFileSync('git', ['ls-files', '*.md'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return list.split('\n').filter((f) => f !== '' && existsSync(f));
  } catch {
    return walk('.', []);
  }
}

const found = [];
for (const file of markdownFiles()) {
  // The site mirrors are generated copies of docs/: the source files are checked.
  if (file.startsWith('site/public/') || file.startsWith('site/src/content/')) continue;
  for (const block of extractMermaid(readFileSync(file, 'utf8'))) found.push({ file, ...block });
}

const problems = [];
for (const b of found) for (const p of blockProblems(b)) problems.push(`${b.file}:${b.line}: ${p}`);

let session;
if (found.length > 0) {
  session = await openMermaid();
  if ('skip' in session) {
    console.log(
      `docs:diagrams: skipped the syntax check, ${session.skip}. ${found.length} blocks were checked for size and description only.`,
    );
    session = undefined;
  }
}
if (session) {
  try {
    for (const b of found) {
      const error = await session.parse(b.source);
      if (error !== undefined)
        problems.push(`${b.file}:${b.line}: Mermaid cannot parse the diagram: ${error}`);
    }
  } finally {
    await session.close();
  }
}

if (problems.length > 0) {
  console.error(`docs:diagrams: ${problems.length} problem(s)\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(
  `docs:diagrams: ${found.length} Mermaid blocks in ${new Set(found.map((b) => b.file)).size} files are fine`,
);
