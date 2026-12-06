import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIAGRAM_RECIPE } from '../src/lib/docs-diagrams.ts';
import type { DiagramEntry } from '../src/lib/docs-diagrams.ts';

const cacheDir = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'diagram-cache');

export const cachePath = (key: string): string => join(cacheDir, `${key}.json`);

/** A cached picture, or undefined when there is none for this source and recipe. */
export function readCache(key: string): DiagramEntry | undefined {
  const path = cachePath(key);
  if (!existsSync(path)) return undefined;
  try {
    const entry = JSON.parse(readFileSync(path, 'utf8')) as DiagramEntry;
    return entry.recipe === DIAGRAM_RECIPE ? entry : undefined;
  } catch {
    return undefined;
  }
}
