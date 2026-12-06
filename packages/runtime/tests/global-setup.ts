import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Build the IIFE bundles and the generated strings module once before the tests run. */
export default function setup(): void {
  const cwd = fileURLToPath(new URL('..', import.meta.url));
  execFileSync('pnpm', ['exec', 'tsdown', '--config', 'tsdown.bundles.config.ts'], {
    cwd,
    stdio: 'pipe',
    // pnpm is a .cmd shim on Windows, which needs a shell to start.
    shell: process.platform === 'win32',
  });
  execFileSync('node', ['scripts/emit-strings.mjs'], { cwd, stdio: 'pipe' });
}
