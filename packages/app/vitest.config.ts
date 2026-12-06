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

export default defineConfig({
  resolve: {
    alias: {
      ...sibling('core', 'src/index.ts'),
      ...sibling('render', 'src/index.ts'),
      ...sibling('runtime', 'src/index.ts'),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 60_000,
  },
});
