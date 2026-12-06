import { defineConfig } from 'tsdown';

// Three self-contained IIFE bundles for the browser, one build per entry because IIFE output
// cannot be code-split. Output goes to build/ and scripts/emit-strings.mjs turns it into
// string constants.
const bundle = (name: string, entry: string, clean: boolean) => ({
  entry: { [name]: entry },
  format: 'iife' as const,
  platform: 'browser' as const,
  target: 'es2022' as const,
  outDir: 'build',
  clean,
  dts: false,
  minify: true,
  sourcemap: false,
  outExtensions: () => ({ js: '.js' }),
});

export default defineConfig([
  bundle('deck', 'src/deck/entry.ts', true),
  bundle('notes', 'src/notes/entry.ts', false),
  bundle('edit', 'src/edit/entry.ts', false),
  bundle('sync', 'src/sync/entry.ts', false),
]);
