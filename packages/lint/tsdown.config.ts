import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  dts: true,
  // The package.json exports point to .js and .d.ts.
  outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
  clean: true,
  sourcemap: false,
});
