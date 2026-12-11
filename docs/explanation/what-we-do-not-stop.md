# What we do not stop

pnyx limits what a deck and an agent can do. This page lists where the limits end, so nobody relies on more than is there. The promises are in [the reference page](../reference/guarantees.md), the model in the [threat model](threat-model.md).

## Safe rendering

- **A deck at `custom` runs code.** The CSP blocks network requests and eval, but a script can still draw over slides, read the slide text, change the page and burn CPU. Read custom scripts before you present. Trust `custom` is the deck author's decision, not a sandbox.
- **A sanitizer is an allowlist, not a proof.** An allowlist gap at `extended` is a bug that would let author HTML do more than intended. The tests try to break it, they cannot show that nothing is left.
- **False content passes.** Safe rendering limits what a deck can do, not what it says. A deck can contain a link that looks like another one.
- **An accepted site is trusted with its frame.** After you accept a host with `--accept-network`, a player or demo of that site runs its own code in a sandboxed frame of the deck. pnyx limits where the frame can point and when it is created. It does not limit what that site does inside its frame.
- **The CSP is relaxed for served pages.** `pnyx dev` and `pnyx serve` allow `script-src 'self'` and `connect-src 'self'` on the way out so the live and sync scripts load. The built files on disk stay as built. Do not host the served pages, host the build folder.
- **Lint and export drive Chromium.** A Chromium vulnerability is outside pnyx.

## The pnyx mark

- **Anyone can remove the mark.** `watermark: false` switches it off, and anyone who edits the source or the output can change it. It is a default label, see [licensing](licensing.md#what-to-expect-from-the-pnyx-mark).

## The guards around agents

- **The agent-session markers are a second line of defence.** A process can unset `CLAUDECODE` or any other marker, and a client that sets none is not detected. The permission system of the client is the first line, see [ADR 0045](../adr/0045-agent-session-guard.md).
- **`PNYX_ALLOW_IN_AGENT_SESSION` is an override by design.** Whoever controls the environment of the shell can set it.
- **`PNYX_MCP_MAX_TRUST` is read from the environment of the server.** An agent that can edit the client's MCP config can change it. That is why `mcp config --output` refuses settings and hook files, and why `init --write` edits only the pnyx entry of an MCP config, after showing the diff and with a backup copy, never a permission or hook setting.
- **Read-only commands stay open.** `update --check`, `migrate --check`, `migrate --dry-run` and `doctor` run in an agent session. They write nothing, and `update --check` makes one registry request.

## The network

- **`pnyx serve --lan` trusts the network.** Anyone who can reach the port can load the deck, and whoever has the clicker link has the token. Use it on a network you trust.
- **The token is in a URL.** `EventSource` cannot set headers, so the event stream takes the token as a query parameter. It can end up in the history of a browser on the same machine.

## Supply chain

- **Provenance shows where a package was built, not that the code is good.** `npm audit signatures` checks origin and integrity, see [supply chain](supply-chain.md).
- **A dependency can be compromised before the release age policy catches it.** The age window lowers the risk, it does not remove it.
