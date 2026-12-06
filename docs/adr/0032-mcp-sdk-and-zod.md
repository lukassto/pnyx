# 0032: The official TypeScript SDK, version 2, for the MCP server

Status: Accepted

## Context

[ADR 0007](0007-mcp-tool-set.md) fixes the tool set and names the official TypeScript SDK. The SDK has two lines. `@modelcontextprotocol/sdk` 1.x is the legacy line on its own branch. `@modelcontextprotocol/server` and `@modelcontextprotocol/client` 2.x are the current line and cover the protocol revisions 2024-10-07 through 2026-07-28. Version 2 takes schemas through Standard Schema and needs `zod` 4.2 or newer, while `core` and `cli` pin `zod` 4.1.12.

The server must register tools with output schemas and annotations, serve resources and prompts over stdio, and be testable in memory.

## Decision

`@pnyx/mcp` depends on `@modelcontextprotocol/server` 2.x and on `zod` pinned to an exact version of its own. `@modelcontextprotocol/client` is a development dependency for tests only. Tools use `registerTool` with an input schema, an output schema and the four annotations. Resources and prompts use `registerResource` and `registerPrompt`. The bin file connects `StdioServerTransport`, and tests connect the client and the server through `InMemoryTransport.createLinkedPair`.

`@pnyx/mcp` does not pass any schema of `core` to the SDK. The tool input schemas are its own and describe the operations loosely, and `core` validates the content and returns the errors. This keeps the two `zod` versions apart: they never meet.

The server speaks to clients of older revisions, because the SDK negotiates the version. The server makes no use of features that only exist in the newest revision.

## Consequences

- The tool list, the schemas and the error mapping are tested through the protocol, so SDK validation of `structuredContent` is part of the tests.
- Every package pins the same `zod` version (4.6.7). Two copies made a schema from one package fail type checks in another, so a move to a newer version happens in all packages at once, after the release age policy allows it.
- `InMemoryTransport.createLinkedPair` exercises the behaviour of earlier revisions. The Inspector smoke test (`pnpm --filter @pnyx/mcp smoke`) covers the real stdio path once per release.
- A hand-written JSON-RPC server, or a framework on top of the SDK, would save a dependency and cost protocol work. Both were rejected.
- Both new runtime dependencies are accepted by this record, as AGENTS.md requires.
