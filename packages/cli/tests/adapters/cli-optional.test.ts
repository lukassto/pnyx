import { describe, expect, it } from 'vitest';
import { createMcpLoader } from '../../src/adapters/mcp-loader';
import { isLoopback } from '../../src/adapters/server/security';

describe('optional mcp package missing', () => {
  it('names the install step', async () => {
    const mcp = await createMcpLoader(() =>
      Promise.reject(new Error('Cannot find package')),
    ).start();
    expect(!mcp.ok && mcp.error[0]?.code).toBe('E_CLI_DEP_MCP');
  });
});

describe('isLoopback', () => {
  it('knows the loopback addresses', () => {
    expect(isLoopback('127.0.0.1')).toBe(true);
    expect(isLoopback('::1')).toBe(true);
    expect(isLoopback('::ffff:127.0.0.1')).toBe(true);
    expect(isLoopback('192.168.1.5')).toBe(false);
    expect(isLoopback(undefined)).toBe(false);
  });
});
