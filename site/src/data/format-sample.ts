import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** The slide of the starter deck that the landing page shows as source and as rendered output. */
export const SAMPLE_SLIDE_ID = 'three-ideas';

/** Source of one slide, cut from the real example deck so the text cannot drift from it. */
export function slideSource(deck: string, id: string): string {
  const chunk = deck
    .split(/^---$/m)
    .map((part) => part.trim())
    .find((part) => new RegExp(`^id: ${id}$`, 'm').test(part));
  if (chunk === undefined) throw new Error(`Slide "${id}" is not in the example deck`);
  return chunk;
}

export function sampleSource(path = resolve(process.cwd(), '..', 'examples', 'starter', 'deck.md')): string {
  return slideSource(readFileSync(path, 'utf8'), SAMPLE_SLIDE_ID);
}
