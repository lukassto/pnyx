import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Sibling packages are used from their build when it exists, from source otherwise.
const sibling = (name: string, entry: string) => {
  const built = fileURLToPath(new URL(`../${name}/dist/index.js`, import.meta.url));
  return existsSync(built)
    ? {}
    : { [`@pnyx/${name}`]: fileURLToPath(new URL(`../${name}/${entry}`, import.meta.url)) };
};

// @pnyx/app has several entry points, each one maps to its source file. The subpaths come first
// because the first matching alias wins.
const app = (entry: string, file: string) => {
  const built = fileURLToPath(new URL('../app/dist/index.js', import.meta.url));
  return existsSync(built)
    ? {}
    : { [`@pnyx/app${entry}`]: fileURLToPath(new URL(`../app/src/${file}`, import.meta.url)) };
};

export default defineConfig({
  resolve: {
    alias: {
      ...app('/node', 'node/index.ts'),
      ...app('/clients', 'clients/index.ts'),
      ...app('/testing', 'testing/index.ts'),
      ...app('', 'index.ts'),
      ...sibling('core', 'src/index.ts'),
      ...sibling('render', 'src/index.ts'),
      ...sibling('runtime', 'src/index.ts'),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 60_000,
    globalSetup: ['tests/global-setup.ts'],
  },
});
