# 0044: Server transport and budgets

Status: Accepted

Related: Completes the third transport named in [0015](0015-sync-transports-and-convergence.md).

## Context

`BroadcastChannel` and `storage` events never cross machines, so a phone clicker or a second laptop needs the server. The static bundles must stay free of network code, because the CSP of a built page says `connect-src 'none'` ([0023](0023-csp-static-pages.md)).

## Decision

- The transport is server-sent events in, POST out: `GET /__pnyx/events` and `POST /__pnyx/command` with `Authorization: Bearer <token>`. The server relays every valid command to all subscribers. `EventSource` cannot set headers, so the stream also accepts `?token=`.
- The token comes from the URL fragment (`#token=`, which the browser never sends), then from session storage, then from `GET /__pnyx/capabilities`, which includes it for a loopback client only. A phone gets the token from the link the terminal prints.
- The transport is a separate script, `/__pnyx/sync.js`. The servers add it to every HTML page they serve, and it hands the transport to the page runtime as the detail of a `pnyx:transport` event. The static bundles only listen for that event, so a built file carries no network code and nothing to switch on.
- The CSP of a served page is relaxed on the way out only: `script-src` gains `'self'` and `connect-src 'none'` becomes `connect-src 'self'`. The files on disk stay as built.
- A closed stream is reopened with exponential backoff from 500 ms to 15 s, with jitter between 50 and 100 percent of the delay. A phone that sleeps joins again without a reload.
- The phone clicker is a peer of the sync protocol: it sends `nav` messages with its own sender id and Lamport counter and reads the deck data from `/__pnyx/clicker-data`.
- Budgets (gzip): the small attach hook that accepts the transport costs about 150 bytes in each page bundle, so the page budgets were raised (the current figures are in `.size-limit.json`). The server transport script has 2 KB. The CLI budget is 80 KB because it now carries the lifecycle commands (doctor, update, migrate, mcp config, completion).
- The dirty-field deferral is done by the live script, which watches the attribute `data-pnx-dirty` on `<html>` and waits with a reload while it is set.

The endpoints are listed in the [dev server reference](../reference/dev-server.md) and the messages in the [sync protocol](../reference/sync-protocol.md).

## Consequences

- Static output is unchanged and needs no server. Only served pages can sync across machines.
- Whoever has the token can send commands. `--lan` is an explicit choice.
- Receivers validate every message as before, so a rogue peer can send only what the protocol allows.

## Research

Checked on 2026-12-02.

- `EventSource` takes a URL and an optional `withCredentials` flag, so it has no way to set request headers. A token must go in the URL or in a cookie. A `fetch` based client could send a header, at the cost of a hand-written stream parser.
- The browser reconnects an `EventSource` by itself after a drop, honours a `retry:` field, and sends `Last-Event-ID`. It does not retry after a non-200 answer or a wrong content type, and then the state is `CLOSED`. pnyx closes the source on error and reconnects on its own schedule, so a refused token backs off instead of stopping for good.
- The Screen Wake Lock API (`navigator.wakeLock.request("screen")`) needs a secure context, which includes `localhost`. The lock is released when the page is hidden, so it must be requested again on `visibilitychange`. Support is recent and the request can fail on low battery, so it is feature-detected. A phone clicker on a plain `http://` LAN address is not a secure context, so there the lock may be unavailable.
