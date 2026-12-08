import { describe, expect, it } from 'vitest';
import { buildCsp, frameSourcesOf } from '../../src/csp/policy';

const base = { scriptHashes: ["'sha256-x'"], external: false, liveReload: false } as const;

describe('policy of a page without frames', () => {
  it('is byte for byte what it was before video and demo slides', () => {
    expect(buildCsp(base)).toBe(
      "default-src 'none'; script-src 'sha256-x'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'",
    );
    expect(buildCsp({ ...base, external: true, liveReload: true, media: true })).toBe(
      "default-src 'none'; script-src 'sha256-x' 'self'; style-src 'unsafe-inline' 'self'; img-src data: 'self'; font-src data: 'self'; media-src data: 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'",
    );
  });

  it('has no frame-src, so frames fall back to the closed default', () => {
    expect(buildCsp({ ...base, frameSrc: [] })).not.toContain('frame-src');
  });
});

describe('policy of a page that frames accepted hosts', () => {
  it('adds exactly one frame-src with exactly those origins', () => {
    const policy = buildCsp({
      ...base,
      frameSrc: ['https://www.youtube-nocookie.com', 'http://localhost:5173'],
    });
    expect(policy).toBe(
      "default-src 'none'; script-src 'sha256-x'; style-src 'unsafe-inline'; img-src data:; font-src data:; frame-src https://www.youtube-nocookie.com http://localhost:5173; connect-src 'none'; base-uri 'none'; form-action 'none'",
    );
    expect(policy.match(/frame-src/g)).toHaveLength(1);
  });

  it('leaves every other directive as it was', () => {
    const plain = buildCsp(base).split('; ');
    const framed = buildCsp({ ...base, frameSrc: ['https://player.vimeo.com'] }).split('; ');
    expect(framed.filter((rule) => !rule.startsWith('frame-src'))).toEqual(plain);
  });

  it('reads the hosts back from a built page', () => {
    const csp = buildCsp({
      ...base,
      frameSrc: ['https://player.vimeo.com', 'http://localhost:5173'],
    });
    const page = `<meta http-equiv="Content-Security-Policy" content="${csp.replaceAll("'", '&#39;')}">`;
    expect(frameSourcesOf(page)).toEqual(['https://player.vimeo.com', 'http://localhost:5173']);
    expect(
      frameSourcesOf(`<meta http-equiv="Content-Security-Policy" content="${buildCsp(base)}">`),
    ).toEqual([]);
    expect(frameSourcesOf('<html></html>')).toEqual([]);
  });
});
