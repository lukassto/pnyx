import { readFileSync } from 'node:fs';
import { themeImport } from '../../../src/services/theme-import/index';
import type { ThemeImportInput } from '../../../src/services/theme-import/index';
import { makeDeps } from '../../../src/testing/deps';
import { textOf } from '../../../src/testing/memory-fs';

/** A neutral fixture page of this repository. */
export const fixture = (name: string): string =>
  readFileSync(new URL(`../../fixtures/theme-import/${name}.html`, import.meta.url), 'utf8');

/** Runs the import over an in-memory project. Files are given relative to the project root. */
export async function runImport(
  files: Record<string, string | Uint8Array>,
  input: Partial<ThemeImportInput> & { file: string },
) {
  const { deps, fs } = makeDeps(files);
  const result = await themeImport(deps, {
    out: undefined,
    name: undefined,
    dryRun: false,
    force: false,
    ...input,
  });
  return { result, fs, text: (path: string): string => textOf(fs, path) ?? '' };
}

/** A page with the given CSS in one style element. */
export const page = (css: string, body = '<p>x</p>'): string =>
  `<!doctype html><html><head><style>${css}</style></head><body>${body}</body></html>`;

/** The bytes of a tiny, valid PNG file. */
export const PNG = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  ),
  (c) => c.charCodeAt(0),
);
