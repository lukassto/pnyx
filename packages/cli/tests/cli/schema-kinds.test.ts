import { describe, expect, it } from 'vitest';
import { runCli } from '../helpers/host';

describe('schema command', () => {
  it('prints the JSON Schemas of the design kinds with the header', async () => {
    for (const kind of ['theme', 'template', 'layout']) {
      const r = await runCli(['schema', kind]);
      expect(r.code).toBe(0);
      const schema = JSON.parse(r.out) as { properties: Record<string, { const?: unknown }> };
      expect(schema.properties.pnyx?.const).toBe(kind);
    }
  });
});
