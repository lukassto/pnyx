import { mkdtemp, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ServiceDeps } from '@pnyx/app';
import { createNodeDeps } from '@pnyx/app/node';
import { createAppServices } from '../../src/services/app-services';

/** The app services over a temporary workspace root, wired like the server wires them. */
export async function realWorkspace(override: Partial<ServiceDeps> = {}) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'pnyx-mcp-')));
  const node = createNodeDeps({
    root,
    env: {},
    process,
    log: { step: () => undefined, warn: () => undefined },
  });
  const deps: ServiceDeps = {
    ...node,
    clock: { now: () => 0 },
    system: {
      ...node.system,
      hasModule: () => Promise.resolve(false),
      writable: () => Promise.resolve(true),
    },
    ...override,
  };
  return { root, deps, services: createAppServices(deps) };
}
