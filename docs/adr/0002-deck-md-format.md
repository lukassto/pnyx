# 0002: One deck.md file instead of YAML or MDX

Status: Accepted

## Context

Agents need a format they can write reliably and a human can review. Three options were considered: a pure YAML slide list, MDX or a TypeScript config, and a Markdown file with typed blocks. Pure YAML has the Norway problem (`no` becomes a boolean), indentation errors and awkward multi-line text. MDX and TypeScript configs execute code when loaded.

## Decision

The canonical source is one `deck.md` file. YAML frontmatter holds the title, language, duration, theme and brand. Slides are separated by `---`. Each slide starts with a typed block, `::: type`, that contains YAML fields and ends with `:::`. Speaker notes follow under a `Notes:` line as light Markdown. The MCP server accepts JSON validated by the same schema. `pnyx export-script` derives a speaker script from the notes.

## Consequences

- Notes live with their slide, so they cannot drift.
- The file loads without executing anything.
- The parser and serializer must round-trip, so edits by operations keep the file readable.
- YAML inside blocks is parsed with a restricted, strict mode to avoid implicit typing surprises.
