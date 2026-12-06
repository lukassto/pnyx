# 0023: Content-Security-Policy for static pages

Status: Accepted

## Context

Decks open from `file://` and from any static host, so the policy must be a meta tag. A deck must not reach a network. Meta tags cannot carry `frame-ancestors`, `report-uri` or `sandbox`.

## Decision

Every page has `default-src 'none'`, `connect-src 'none'` (`'self'` only with `liveReload`), `base-uri 'none'` and `form-action 'none'`. Images and fonts allow `data:` and, in multi-file mode, `'self'`.

- Single-file pages list the SHA-256 of their one inline script, computed at build time by an own pure SHA-256 (checked against `node:crypto` in the tests). `</script` is escaped inside the inline code before hashing.
- Multi-file pages use `script-src 'self'`. Hash sources only match external scripts together with an `integrity` attribute, and subresource integrity does not work for `file://` pages. The multi-file output was loaded from `file://` in Chromium, Firefox and WebKit and works in all three.
- `style-src` allows `'unsafe-inline'`. The stage size and a few values are set through `style`, and the runtime sets styles through the CSSOM. CSS cannot load anything here, because images and fonts are limited to the page itself and data URIs and there is no network.
- No `'unsafe-eval'` anywhere.

## Consequences

- A deck page cannot load or send anything over a network. The tests assert no external URL and no `fetch(` in single-file output.
- Anyone who wants hashes for the multi-file scripts can host the folder and add a header policy.
- Clickjacking protection needs a response header, which a static file cannot set.
