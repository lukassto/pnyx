import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Tests read the sibling packages from source so they never wait for a build.
const src = (name: string, entry = 'src/index.ts') =>
  fileURLToPath(new URL(`../${name}/${entry}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@pnyx\/app\/node$/, replacement: src('app', 'src/node/index.ts') },
      { find: /^@pnyx\/app\/clients$/, replacement: src('app', 'src/clients/index.ts') },
      { find: /^@pnyx\/app\/testing$/, replacement: src('app', 'src/testing/index.ts') },
      { find: /^@pnyx\/app$/, replacement: src('app') },
      { find: /^@pnyx\/lint$/, replacement: src('lint') },
      { find: /^@pnyx\/core$/, replacement: src('core') },
      { find: /^@pnyx\/render$/, replacement: src('render') },
      { find: /^@pnyx\/runtime$/, replacement: src('runtime') },
    ],
  },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
});
