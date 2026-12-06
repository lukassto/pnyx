import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    bin: 'src/bin.ts',
    start: 'src/start.ts',
    index: 'src/index.ts',
    docs: 'src/docs/index.ts',
  },
  format: 'esm',
  platform: 'node',
  target: 'node22',
  dts: true,
  clean: true,
  sourcemap: false,
  fixedExtension: false,
  // The MCP server is loaded lazily by name, so the bundler must not try to resolve it. The optional
  // peers are only named in @pnyx/app.
  deps: {
    neverBundle: ['@pnyx/mcp'],
  },
});
