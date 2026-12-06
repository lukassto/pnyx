# 0001: TypeScript on Node

Status: Accepted

## Context

The tool must validate data, render HTML, run a CLI and an MCP server, and drive a browser for lint and export. The MCP SDK, Zod and Playwright are first-class in TypeScript. A compiled language would give a single binary but would split the schema, the renderer and the browser tooling across ecosystems.

## Decision

pnyx is written in TypeScript on Node 22 and 24, built with tsdown and tested with Vitest. The core is pure and runs in any JavaScript runtime. A compiled binary through Bun stays possible later if people ask for it.

## Consequences

- One language for schema, renderer, CLI, MCP server and runtime scripts.
- Installation needs Node. A standalone binary is not part of the first releases.
- The core must not use Node or DOM APIs, so it stays portable. ESLint enforces this.
