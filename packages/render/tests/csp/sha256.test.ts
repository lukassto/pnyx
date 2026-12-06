import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { buildCsp } from '../../src/csp/policy';
import { cspHash, sha256, toHex } from '../../src/csp/sha256';

const node = (data: Uint8Array): string => createHash('sha256').update(data).digest('hex');

describe('sha256', () => {
  it('matches the known vectors', () => {
    expect(toHex(sha256(new Uint8Array()))).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(toHex(sha256(new TextEncoder().encode('abc')))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('agrees with node:crypto for any input, including block boundaries', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), (bytes) => {
        expect(toHex(sha256(bytes))).toBe(node(bytes));
      }),
    );
    for (const length of [55, 56, 63, 64, 65, 119, 120])
      expect(toHex(sha256(new Uint8Array(length)))).toBe(node(new Uint8Array(length)));
  });

  it('formats a CSP source', () => {
    expect(cspHash('abc')).toBe("'sha256-ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='");
  });
});

describe('csp policy', () => {
  it('closes everything and lists only the given script hashes', () => {
    const policy = buildCsp({ scriptHashes: ["'sha256-x'"], external: false, liveReload: false });
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("script-src 'sha256-x'");
    expect(policy).toContain("connect-src 'none'");
    expect(policy).not.toContain("'unsafe-eval'");
    expect(policy).not.toMatch(/https?:/);
  });

  it('allows files next to the page and the dev server only when asked', () => {
    const policy = buildCsp({ scriptHashes: [], external: true, liveReload: true });
    expect(policy).toContain("script-src 'self'");
    expect(policy).toContain("connect-src 'self'");
  });
});
