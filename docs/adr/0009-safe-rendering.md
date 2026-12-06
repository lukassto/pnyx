# 0009: Safe rendering

Status: Accepted

## Context

Decks come from agents and from templates written by others, and they are opened in a browser. A deck must not be a way to run code or leak files.

## Decision

Rendering is done by typed string renderers. All text is escaped. Markdown is a subset parsed with raw HTML disabled. Links may be https, mailto or relative. Images must be inside the deck folder. A Content-Security-Policy meta tag allows only the runtime script by hash. Themes are validated tokens. The output works as a static folder and as a single file, and the deck carries no framework.

## Consequences

- A valid deck cannot add script, style or remote resources.
- Authors cannot embed iframes or arbitrary widgets. This is deliberate, see [why pnyx](../explanation/why-pnyx.md).
- Every new slide type needs a test that tries to break escaping.
