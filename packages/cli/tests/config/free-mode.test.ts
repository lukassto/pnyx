import { describe, expect, it } from 'vitest';
import { configFromEnv } from '../../src/config/env';
import { parseConfig } from '../../src/config/load';
import { resolveTrust } from '../../src/config/trust';
import { runCli } from '../helpers/host';

const HTML_DECK = `---
title: Free mode
schemaVersion: 1
---

::: title
title: Free mode
:::

---

::: html
html: "<p>Made by hand</p>"
:::
`;

const build = (argv: string[], options: { env?: Record<string, string>; config?: string } = {}) =>
  runCli(['build', '--no-lint', ...argv], { files: { 'deck.md': HTML_DECK }, ...options });

describe('resolveTrust', () => {
  const file = 'pnyx.config.yaml';
  it('is off without a setting', () => {
    expect(resolveTrust(undefined, undefined, { level: undefined, file })).toEqual({
      owner: undefined,
      ignored: [],
    });
  });
  it('lets the flag beat the environment and the environment beat the project file', () => {
    expect(resolveTrust('custom', 'strict', { level: 'extended', file }).owner).toEqual({
      level: 'custom',
      source: 'the flag --trust',
    });
    expect(resolveTrust(undefined, 'custom', { level: 'extended', file }).owner?.source).toBe(
      'PNYX_TRUST',
    );
    expect(resolveTrust(undefined, undefined, { level: 'extended', file }).owner).toEqual({
      level: 'extended',
      source: 'the project config pnyx.config.yaml',
    });
  });
  it('never lets a project file grant custom, which a received deck could carry', () => {
    const r = resolveTrust(undefined, undefined, { level: 'custom', file });
    expect(r.owner).toBeUndefined();
    expect(r.ignored).toEqual([{ level: 'custom', file }]);
  });
});

describe('trust settings', () => {
  it('reads PNYX_TRUST and refuses an unknown level', () => {
    expect(configFromEnv((n) => (n === 'PNYX_TRUST' ? 'extended' : undefined))).toEqual({
      ok: true,
      value: { trust: { default: 'extended' } },
    });
    const bad = configFromEnv((n) => (n === 'PNYX_TRUST' ? 'root' : undefined));
    expect(!bad.ok && bad.error[0]?.code).toBe('E_CLI_ENV_INVALID');
  });
  it('accepts trust.default in the config file and nothing else under trust', () => {
    expect(parseConfig('trust:\n  default: extended\n', 'f').ok).toBe(true);
    expect(parseConfig('trust:\n  default: root\n', 'f').ok).toBe(false);
    expect(parseConfig('trust:\n  grant: custom\n', 'f').ok).toBe(false);
  });
});

describe('free mode on build', () => {
  it('needs a grant for an html slide without free mode', async () => {
    const ran = await build([]);
    expect(ran.code).not.toBe(0);
    expect(ran.err).toContain('E_TRUST_REQUIRED');
  });
  it('builds with --trust and names the source in the notice', async () => {
    const ran = await build(['--trust', 'extended']);
    expect(ran.err).toContain('E_TRUST_FREE_MODE');
    expect(ran.err).toContain('the flag --trust');
    expect(ran.code).toBe(0);
  });
  it('builds with PNYX_TRUST, also in an agent session', async () => {
    const ran = await build([], { env: { PNYX_TRUST: 'extended', CLAUDECODE: '1' } });
    expect(ran.code).toBe(0);
    expect(ran.err).toContain('PNYX_TRUST');
  });
  it('refuses the flag in an agent session, so an agent cannot grant itself free mode', async () => {
    const ran = await build(['--trust', 'custom'], { env: { CLAUDECODE: '1' } });
    expect(ran.err).toContain('E_CLI_AGENT_SESSION');
    expect(ran.code).not.toBe(0);
  });
  it('refuses an unknown level on the flag', async () => {
    const ran = await build(['--trust', 'everything']);
    expect(ran.err).toContain('E_CLI_USAGE_BAD_VALUE');
  });
  it('takes extended from the project file and ignores custom there with a warning', async () => {
    const ok = await build([], { config: 'trust:\n  default: extended\n' });
    expect(ok.code).toBe(0);
    const ignored = await build([], { config: 'trust:\n  default: custom\n' });
    expect(ignored.err).toContain('E_TRUST_REQUIRED');
    expect(ignored.code).not.toBe(0);
  });
});
