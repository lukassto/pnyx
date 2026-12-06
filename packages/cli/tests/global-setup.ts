import { execFileSync } from 'node:child_process';
import * as path from 'node:path';

/** The e2e tests run the built binary and its `@pnyx/app` dependency. `pnpm test` runs before `pnpm build`, so build both once here. */
export default function setup(): void {
  for (const dir of ['../../app', '..'])
    execFileSync('pnpm', ['exec', 'tsdown'], {
      cwd: path.resolve(import.meta.dirname, dir),
      stdio: 'ignore',
      // pnpm is a .cmd shim on Windows, which needs a shell to start.
      shell: process.platform === 'win32',
    });
}
