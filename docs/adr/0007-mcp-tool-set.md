# 0007: The MCP tool set

Status: Accepted

## Context

Agents that cannot run a shell need the same abilities through MCP. A large tool set costs context and invites wrong calls.

## Decision

The stdio server uses the official TypeScript SDK and offers a small set of tools: `deck_new`, `deck_get`, `deck_apply` (atomic batch operations with a dry run), `deck_validate` (schema and lint), `deck_render` (PNG or contact sheet as image content), `deck_build`, `deck_catalog` and `deck_templates`. Tools declare output schemas and annotations, return results in a deterministic order, and give errors that teach the fix. Paths are confined to a workspace root after resolving real paths. Resources expose the deck, the layout catalog and a style guide, and a prompt starts a deck of a given length on a given topic.

## Consequences

- Tool calls map to services shared with the CLI, so behaviour is the same.
- Batch operations make a multi-step edit atomic.
- The workspace root limits damage from a wrong path.
