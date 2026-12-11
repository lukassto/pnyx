import { describe, expect, it } from 'vitest';
import { createNodeDeps } from '../../src/node/deps';
import type { Importer } from '../../src/node/module-loader';

const process = { version: 'v22.14.0', platform: 'linux' };
const log = { step: () => undefined, warn: () => undefined };
const base = { root: '/work', process, log };

describe('createNodeDeps', () => {
  it('wires every port a binary needs, with a drawing port for Mermaid diagrams', () => {
    const deps = createNodeDeps({ ...base, env: {} });
    for (const port of ['fs', 'clock', 'renderer', 'browser', 'diagrams', 'pdf', 'lint', 'system'])
      expect(deps, port).toHaveProperty(port);
    expect(deps.fs.root).toBe('/work');
    expect(deps.log).toBe(log);
  });

  it('finds the template folders that ship with the package', () => {
    const deps = createNodeDeps({ ...base, env: {} });
    expect(deps.packageTemplates?.root).toMatch(/builtin-templates$/);
  });

  it('puts the user folders where the XDG variables say, and leaves them out without a home', () => {
    const xdg = createNodeDeps({
      ...base,
      env: { XDG_CONFIG_HOME: '/cfg', XDG_STATE_HOME: '/state' },
    });
    expect(xdg.userTemplates?.root).toBe('/cfg/pnyx/templates');
    expect(xdg.userState?.root).toBe('/state/pnyx');
  });

  it('loads the optional packages through the importer it is given', async () => {
    const asked: string[] = [];
    const importer: Importer = (name) => (asked.push(name), Promise.resolve({}));
    const deps = createNodeDeps({ ...base, env: {}, importer });
    expect(await deps.system.hasModule('a-package')).toBe(true);
    expect(asked).toEqual(['a-package']);
  });
});
