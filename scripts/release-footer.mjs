// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Builds the standard footer of a GitHub release from .github/release-footer.md and appends it to
// the release notes that release-please wrote. The functions are pure. The command line part at the
// end reads the notes from stdin and prints the new notes, so the workflow and a maintainer can run
// the same code: node scripts/release-footer.mjs --tag v0.3.0 --repo owner/name [--tags "v0.2.0 v0.3.0"]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The line that marks notes which already carry the footer. */
export const MARKER = '<!-- pnyx-release-footer -->';

const tagPattern = /^v(\d+)\.(\d+)\.(\d+)$/;
const parts = (tag) => tagPattern.exec(tag)?.slice(1).map(Number);

function compare(a, b) {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/** The highest `vX.Y.Z` tag below `current`, or an empty string when there is none. */
export function previousTag(tags, current) {
  const now = parts(current);
  if (!now) return '';
  const older = tags
    .filter((tag) => parts(tag) && compare(parts(tag), now) < 0)
    .sort((a, b) => compare(parts(a), parts(b)));
  return older.at(-1) ?? '';
}

/** The compare base: the previous `v` tag, else the anchor commit of the first release, else none. */
export function compareBase(tags, current, anchor) {
  return previousTag(tags, current) || anchor || '';
}

const shortRef = (ref) => (/^[0-9a-f]{40}$/.test(ref) ? ref.slice(0, 7) : ref);

const fill = (text, values) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key) => String(values[key] ?? ''));

/**
 * Fills the template. `{{name}}` is replaced, `{{#each packages}}...{{/each}}` repeats its body
 * once per package, and `{{#if previousTag}}...{{/if}}` is dropped when there is no previous tag.
 */
export function renderFooter({ template, version, tag, previousTag: previous, repo, packages }) {
  const values = { version, tag, previousTag: previous, previousLabel: shortRef(previous), repo };
  const withRows = template.replace(/\{\{#each packages\}\}([\s\S]*?)\{\{\/each\}\}/g, (_, row) =>
    packages.map((name) => fill(row, { ...values, name })).join(''),
  );
  const withIf = withRows.replace(/\{\{#if previousTag\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, body) =>
    previous ? body : '',
  );
  return `${fill(withIf, values).trim()}\n`;
}

/** Appends the footer once: notes that carry the marker come back unchanged. */
export function appendFooter(notes, footer) {
  if (notes.includes(MARKER)) return notes;
  return `${notes.trimEnd()}\n\n${footer}`;
}

/** The names of the published packages under `dir`, in directory order. */
export function publishedPackages(dir) {
  return readdirSync(dir)
    .sort()
    .map((entry) => JSON.parse(readFileSync(join(dir, entry, 'package.json'), 'utf8')))
    .filter((json) => !json.private)
    .map((json) => json.name);
}

function option(argv, name) {
  const at = argv.indexOf(`--${name}`);
  return at === -1 ? '' : (argv[at + 1] ?? '');
}

function main(argv) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const tag = option(argv, 'tag');
  if (!parts(tag)) throw new Error(`--tag must look like v1.2.3, got "${tag}"`);
  const config = JSON.parse(readFileSync(join(root, 'release-please-config.json'), 'utf8'));
  const anchor = config['bootstrap-sha'] ?? '';
  const footer = renderFooter({
    template: readFileSync(join(root, '.github', 'release-footer.md'), 'utf8'),
    version: tag.slice(1),
    tag,
    previousTag: compareBase(option(argv, 'tags').split(/\s+/), tag, anchor),
    repo: option(argv, 'repo'),
    packages: publishedPackages(join(root, 'packages')),
  });
  process.stdout.write(appendFooter(readFileSync(0, 'utf8'), footer));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
