# Architecture

This page explains how pnyx is built: the packages, which one may depend on which, how a `deck.md` becomes an HTML page, and how the deck page and the speaker page stay in step. The reasons for single choices are in the [decision records](../README.md#decisions).

## What are the layers?

pnyx has one core and three ways in. The core knows what a deck is. The renderer turns a deck into pages. The three doors, the CLI, the MCP server and the skill, call the same code, so they cannot disagree about what a valid deck is.

```mermaid
flowchart TD
  subgraph doors [Three ways in]
    SK[Skill instructions]
    MS[MCP server]
    CL[CLI]
  end
  subgraph pk [Packages]
    MCP["@pnyx/mcp"]
    CLI["@pnyx/cli"]
    APP["@pnyx/app"]
    LINT["@pnyx/lint (optional)"]
    REN["@pnyx/render"]
    RUN["@pnyx/runtime"]
    CORE["@pnyx/core"]
  end
  SK -.-> MCP
  MS --> MCP
  CL --> CLI
  MCP --> APP
  CLI --> APP
  CLI -.-> MCP
  APP --> REN
  APP --> CORE
  APP -.-> LINT
  LINT --> REN
  LINT --> CORE
  REN --> RUN
  REN --> CORE
```

The diagram shows the skill, the MCP server and the CLI on top. `@pnyx/mcp` and `@pnyx/cli` are thin adapters over `@pnyx/app`, which holds the operations and uses `@pnyx/render` and `@pnyx/core`, and the optional `@pnyx/lint` through a type and a lazy import. The dotted arrow from the CLI to the MCP server is the dynamic import behind `pnyx mcp`. `@pnyx/render` builds on `@pnyx/runtime` and `@pnyx/core`.

## Which package does what?

| Package | Role | Depends on |
| --- | --- | --- |
| `@pnyx/core` | The Zod schema, the `deck.md` parser and serializer, validation, operations, templates, the message catalog and defaults. No file system, no DOM. | nothing of ours |
| `@pnyx/runtime` | The browser code of the deck page and the speaker page, built as strings, plus the sync protocol and the interface messages. | nothing of ours |
| `@pnyx/render` | Slide renderers, the theme compiler, layouts, fonts, icons, the Content-Security-Policy and the final pages. No file system. | `core`, `runtime` |
| `@pnyx/lint` | Opens the rendered pages in headless Chromium, measures them and takes screenshots. Playwright is an optional peer. | `core`, `render` |
| `@pnyx/app` | The application layer: the operations as services over ports, the export writers, the client configs, and the real Node ports (`./node`) with the default wiring `createNodeDeps`. It alone declares and loads the optional peers (Playwright, Mermaid, pdf-lib, lint). No argument parsing, no MCP protocol, no terminal. | `core`, `render`, optional `lint` |
| `@pnyx/cli` | The `pnyx` command: argument parsing, commands, the wizard, the terminal, the dev server and the phone clicker. | `app`, `mcp` (loaded at run time) |
| `@pnyx/mcp` | The MCP server: the tools, resources and prompts over the services of `app`. It runs without the CLI. | `app`, `core`, `render` |

Environment and design values (hosts, ports, URLs, file names, timeouts, colours) are not typed into the packages. They live in `config/defaults.yaml` and `config/theme.yaml`, one schema validates them, and a generator writes a constants module per package, see [ADR 0058](../adr/0058-yaml-config-for-environment-and-design-values.md).

Dependencies point down only: a package never imports one that sits above it, and nothing imports `@pnyx/cli`. The package graph has no cycle. The only link from the CLI to the MCP server is not an import: `@pnyx/cli` lists `@pnyx/mcp` as a dependency and loads it with a dynamic import when you run `pnyx mcp`, so `npx -y @pnyx/cli mcp` installs both. `npx -y @pnyx/mcp` starts the same server without the CLI. ESLint enforces the direction in `eslint.config.js`, and packages import each other only through their `exports`. The services are factory functions that take their ports as arguments. Only the bin files of `cli` and `mcp` choose real ports, and they take them from `@pnyx/app/node`, see [ADR 0010](../adr/0010-dependency-injection.md) and [ADR 0057](../adr/0057-application-layer-package.md).

## How does a deck become a page?

```mermaid
flowchart TD
  A[deck.md] -->|"parse (core)"| B[Deck]
  B -->|"validate (core)"| C[Deck and warnings]
  C -->|"resolve (render)"| D[RenderInput]
  D -->|"render slides, build chrome (render)"| E["index.html, notes.html, assets"]
  E -.->|"optional: measure and judge (lint)"| F[dist]
```

The diagram shows the build as one line: `deck.md` is parsed and validated in core, resolved and rendered to HTML in render, and optionally measured by lint before it lands in `dist/`.

Errors at any step are values, not exceptions: `{ ok: false, error }` with a stable code, a slide, a field path and a fix. The same data comes back from the CLI, from `--json` and from the MCP tools. See [ADR 0011](../adr/0011-result-type.md) and [error codes](../reference/error-codes.md).

Three rules shape the render step. All text is escaped and Markdown is a small subset, so a deck holds data and not markup. The Content-Security-Policy of each page sets `default-src 'none'` and `connect-src 'none'`, so a built deck loads and sends nothing over a network, see [ADR 0023](../adr/0023-csp-static-pages.md). A deck at the default trust level runs only the pnyx runtime and no author code, see [trust levels](../how-to/trust-levels.md) and [ADR 0009](../adr/0009-safe-rendering.md).

## How do the deck page and the speaker page stay in sync?

Both pages are static files that run the same session code. Each page keeps its own copy of the state: the slide, the build step, the timer, the blackout, the strokes and the marks. Every change becomes a small message, and every message goes out on two transports at once.

```mermaid
sequenceDiagram
  participant D as Deck page (index.html)
  participant S as Speaker page (notes.html)
  Note over D,S: Every message uses both transports
  S->>D: hello (a new page asks)
  D-->>S: state (any peer answers with a snapshot)
  loop every 2 seconds
    D->>S: beat (digest of the state)
    S-->>D: state (only when the digest differs)
  end
```

The diagram shows both transports carrying every message, a new page sending `hello` and any peer answering with a `state` snapshot, then both pages exchanging a `beat` with a state digest every 2 seconds, which triggers a snapshot only when the digests differ.

A receiver drops a message it has seen, validates every field against its type and range, and merges it. Merging is commutative, associative and idempotent, so any delivery order ends in the same state. Positions and the timer are last-writer-wins registers ordered by a Lamport counter, and strokes and marks are grow-only sets, so a lost message heals at the next beat. The wire format, limits and transports are in the [sync protocol](../reference/sync-protocol.md), and the reasons in [ADR 0005](../adr/0005-presenter-sync.md) and [ADR 0015](../adr/0015-sync-transports-and-convergence.md).

With `pnyx dev` the speaker page also edits notes and writes marks to a file. That path goes through the dev server and is described in the [dev server reference](../reference/dev-server.md).

## What stays outside the packages?

- `skills/pnyx` holds the agent skill. Its layout and theme files are generated from the schema.
- `examples/` holds neutral decks that double as test fixtures.
- `site/` is the website and `e2e/` the browser tests. Neither is published to npm.
- `docs/reference` is generated where it can be: the CLI help, the MCP tool tables, the lint rules and the error codes come from the catalogs, and `pnpm docs:drift` fails when they differ.
