// Copies the built example decks (examples/*/dist) into public/demos/<name> so the landing page can
// embed them. When no deck was built, it removes stale copies and exits cleanly: the page then
// shows the CSS model of the deck instead.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const examplesDir = join(siteDir, '..', 'examples');
const outDir = join(siteDir, 'public', 'demos');

/** Example names whose dist folder holds an index.html. */
export function findBuiltExamples(root) {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, 'dist', 'index.html')))
    .map((entry) => entry.name)
    .sort();
}

export function copyDemos(root = examplesDir, target = outDir) {
  rmSync(target, { recursive: true, force: true });
  const names = findBuiltExamples(root);
  for (const name of names) {
    mkdirSync(join(target, name), { recursive: true });
    cpSync(join(root, name, 'dist'), join(target, name), { recursive: true });
  }
  return names;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const names = copyDemos();
  console.log(names.length ? `copy-demos: ${names.join(', ')}` : 'copy-demos: no built example decks, skipped');
}
