import { defineConfig } from 'tsdown';

// The package entry: pure helpers, uiMessages and the generated string constants.
export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  dts: true,
  clean: true,
  sourcemap: false,
});
