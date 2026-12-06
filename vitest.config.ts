import { defineConfig } from 'vitest/config';

// Every package under packages/ is a project. A package may add its own vitest.config.ts.
export default defineConfig({
  test: {
    projects: ['packages/*', 'tools/eslint-rules', 'config'],
    passWithNoTests: true,
    testTimeout: 20_000,
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.ts'],
      exclude: [
        'packages/*/src/**/*.d.ts',
        'packages/*/src/**/index.ts',
        'packages/runtime/src/**/entry.ts', // one-line bootstrap of the browser bundles
        'packages/runtime/src/generated/**',
        'packages/cli/src/bin.ts', // composition root, run by the e2e tests on the built package
        'packages/mcp/src/{main,bin}.ts', // composition root, run by the Inspector smoke test on the built package
        // Runs inside Chromium as text, so V8 in Node cannot see it. The integration test covers it.
        'packages/lint/src/collect/{collect,helpers,slide,texts}.ts',
        'packages/lint/src/collect/svg-text.ts', // same: shipped into the page as text by bundle.ts
        'packages/app/src/node/diagram-page.ts', // same: drawInPage is sent to Chromium via toString(), the diagram integration test covers it
      ],
      reporter: ['text-summary', 'text'],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 85 },
    },
  },
});
