import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    node: 'src/node/index.ts',
    clients: 'src/clients/index.ts',
    testing: 'src/testing/index.ts',
  },
  format: 'esm',
  platform: 'node',
  target: 'node22',
  dts: true,
  clean: true,
  sourcemap: false,
  fixedExtension: false,
  // Optional peers are loaded lazily by name, so the bundler must not try to resolve them.
  deps: {
    neverBundle: ['@cantoo/fontkit', '@cantoo/pdf-lib', '@pnyx/lint', 'mermaid', 'playwright-core'],
  },
});
