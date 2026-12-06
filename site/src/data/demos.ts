import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface Demo {
  id: string;
  /** Path below the base path, with the trailing file. */
  path: string;
}

/** Decks that `scripts/copy-demos.mjs` copied into public/demos. Empty when none were built. */
export function listDemos(publicDir = resolve(process.cwd(), 'public', 'demos')): Demo[] {
  if (!existsSync(publicDir)) return [];
  return readdirSync(publicDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(publicDir, entry.name, 'index.html')))
    .map((entry) => ({ id: entry.name, path: `/demos/${entry.name}/index.html` }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
