import { describe, expect, it } from 'vitest';
import { createMcpLoader } from '../../src/adapters/mcp-loader';

describe('the mcp loader', () => {
  it('calls the server of the mcp package', async () => {
    let started = false;
    const mcp = createMcpLoader(() =>
      Promise.resolve({ startServer: () => Promise.resolve(void (started = true)) }),
    );
    expect((await mcp.start()).ok).toBe(true);
    expect(started).toBe(true);
  });
});
