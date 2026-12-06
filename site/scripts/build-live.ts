// Writes the live demo pages into public/live (git-ignored). Run before every site build.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildLiveDemos, loadAssets } from './live-demos.ts';
import { buildSceneDemos } from './scene-demos.ts';

const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const deckDir = join(siteDir, '..', 'examples', 'starter');
const outDir = join(siteDir, 'public', 'live');

const files = [...buildLiveDemos(readFileSync(join(deckDir, 'deck.md'), 'utf8'), loadAssets(deckDir)), ...buildSceneDemos()];
rmSync(outDir, { recursive: true, force: true });
for (const file of files) {
  const target = join(outDir, file.path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, file.content);
}
console.log(`build-live: ${files.length} files in public/live`);
