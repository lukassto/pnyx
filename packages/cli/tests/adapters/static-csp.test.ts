import { describe, expect, it } from 'vitest';
import { allowServerScripts, injectScripts } from '../../src/adapters/server/static';

const meta = (policy: string) => `<meta http-equiv="Content-Security-Policy" content="${policy}">`;

describe('allowServerScripts', () => {
  it('opens scripts and connections to this server, with the quotes as the renderer writes them', () => {
    const html = meta(
      'default-src &#39;none&#39;; script-src &#39;sha256-a&#39;; connect-src &#39;none&#39;',
    );
    expect(allowServerScripts(html)).toBe(
      meta(
        'default-src &#39;none&#39;; script-src &#39;sha256-a&#39; &#39;self&#39;; connect-src &#39;self&#39;',
      ),
    );
  });
  it('keeps a policy that already has self and leaves other pages alone', () => {
    const html = meta("script-src 'self'; connect-src 'self'");
    expect(allowServerScripts(html)).toBe(
      meta('script-src &#39;self&#39;; connect-src &#39;self&#39;'),
    );
    expect(allowServerScripts('<p>no policy</p>')).toBe('<p>no policy</p>');
  });
});

describe('injectScripts', () => {
  it('puts the tags before the end of the body, or at the end without one', () => {
    const enc = (s: string) => new TextEncoder().encode(s);
    const dec = (b: Uint8Array) => new TextDecoder().decode(b);
    expect(dec(injectScripts(enc('<body>x</body>'), ['/a.js', '/b.js']))).toBe(
      '<body>x<script src="/a.js"></script><script src="/b.js"></script></body>',
    );
    expect(dec(injectScripts(enc('x'), ['/a.js']))).toBe('x<script src="/a.js"></script>');
  });
});
