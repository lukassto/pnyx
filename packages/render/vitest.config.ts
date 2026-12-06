import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Use the built runtime when it exists, otherwise its sources, so render tests never wait for it.
const built = fileURLToPath(new URL('../runtime/dist/index.js', import.meta.url));
const source = fileURLToPath(new URL('../runtime/src/index.ts', import.meta.url));

export default defineConfig({
  resolve: { alias: existsSync(built) ? {} : { '@pnyx/runtime': source } },
  // The property tests render many decks, and the default of 5 s is too tight when the whole suite runs in parallel.
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
});
