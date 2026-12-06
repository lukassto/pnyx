import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Tests read the sibling packages from source so they never wait for a build.
const src = (name: string, entry = 'index.ts') =>
  fileURLToPath(new URL(`../${name}/src/${entry}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@pnyx/core': src('core'),
      '@pnyx/render': src('render'),
      '@pnyx/runtime': src('runtime'),
    },
  },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
});
