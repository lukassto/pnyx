# 0027: Optional peers loaded by name, and a local server with four checks

Status: Accepted

## Context

Most commands need only Node. A few need a browser (`render`, `export pdf`, `export png`, the browser lint), a PDF library or the MCP server. Installing a 200 MB browser download for every user to validate a text file would be wrong. `serve` and `dev` also open a port, and a development server that accepts any Host or Origin can be read or driven by a web page through DNS rebinding.

## Decision

Playwright (`playwright-core`), `@cantoo/pdf-lib`, `@pnyx/lint` and `@pnyx/mcp` are optional peer dependencies. Each has one adapter that imports it by a name held in a variable, so the bundler and the type checker leave it alone. A missing package becomes an error value with a code and the exact install command (`E_CLI_DEP_*`, exit code 4), never a stack trace. `doctor` lists what is present. The build gate treats a missing browser lint as a warning and skips the gate, and `--skip-lint` (formerly `--force`) skips it on purpose.

The local server has four checks, tested with a real HTTP client:

1. It binds to `127.0.0.1`. `--lan` binds to all interfaces and prints a warning.
2. The `Host` header must be one of `localhost`, `127.0.0.1` and `[::1]` (and the LAN addresses of this machine with `--lan`) with the real port. Anything else gets 421, which stops DNS rebinding.
3. An `Origin` header, when present, must be this server. There is no CORS header at all.
4. The sync endpoints need a random token, compared in constant time over SHA-256 digests. The token travels in the URL fragment, which browsers never send, and from there as a bearer header. Bodies are capped at 64 KB and must be JSON.

The dev server also lets the presenter page edit the deck: change one text field, insert a slide, save marks (see the [dev server reference](../reference/dev-server.md)). These endpoints pass the same four checks, apply every change as a core operation so the schema validates it, refuse a stale `baseHash` with 409 and never take a file path from the request. The deck file is fixed when the server starts.

Static files go through the same confined file port as everything else, so a link that leaves the folder gives 403. The speaker page is served to loopback clients only, even with `--lan`. The phone clicker page has its own hashed CSP.

## Consequences

- A CI machine without a browser can still validate, build and export notes.
- With `--lan`, anyone on the network can load the deck page and its assets. Notes and sync stay protected. This is stated in the command help and the how-to.
- The live reload stream at `/__pnyx/reload` has no token because it carries only a short text, and the Host and Origin checks keep other web pages from reading it.

## Update, 2026-12-02: no import cycle

`@pnyx/cli` keeps `@pnyx/mcp` as a dependency, so `npx -y @pnyx/cli mcp` installs it. The cli loads `@pnyx/mcp` by name and imports none of its types.

## Update, 2026-12-06: no cycle in the package graph either

`@pnyx/mcp` no longer depends on `@pnyx/cli`, as a peer or otherwise: both use `@pnyx/app`, see [ADR 0057](0057-application-layer-package.md). The client configs that both sides need moved on to `@pnyx/app/clients`. The package graph is acyclic, so `pnpm-workspace.yaml` no longer sets `ignoreWorkspaceCycles` and the root scripts run the packages in one topological pass.

The optional peers (`playwright-core`, `@cantoo/pdf-lib`, `@cantoo/fontkit`, `mermaid`, `@pnyx/lint`) are declared and loaded by `@pnyx/app` alone. `@pnyx/cli` and `@pnyx/mcp` declare none and pass no importer, see [ADR 0057](0057-application-layer-package.md#where-the-optional-peers-are-declared).
