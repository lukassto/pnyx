import { describe, expect, it } from 'vitest';
import { runCli } from '../helpers/host';

describe('dev command', () => {
  it('rejects a host that is not loopback', async () => {
    const r = await runCli(['dev', '--host', 'example.com']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('--host');
  });
});
