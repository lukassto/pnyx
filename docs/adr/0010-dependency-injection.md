# 0010: Dependency injection through factory functions

Status: Accepted

## Context

The core and the renderer must run in tests, in the CLI and in the MCP server without touching the real file system, clock or process. A DI container would add a runtime dependency and hide the wiring.

## Decision

Services are factory functions that take an explicit `deps` object of narrow ports such as file system, clock and renderer. The composition roots are the bin files of `cli` and `mcp`. The real ports live in `@pnyx/app/node`, see [ADR 0057](0057-application-layer-package.md). Services of `app` never import them. `core` and `render` do not import fs or `process` and do not read the clock. There are no containers, decorators or global singletons.

## Consequences

- Tests pass fake ports and an injected clock, so they need no sleeps.
- Wiring is visible in two small files.
- Each port is a small interface, which keeps the layers honest.
