import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'runtime',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['./tests/global-setup.ts'],
    environment: 'node',
    // Property tests run hundreds of cases, and the default of 5 s is too tight under a parallel run.
    testTimeout: 30_000,
  },
});
