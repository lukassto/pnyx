# 0001: llms.txt from our own script, not the starlight-llms-txt plugin

Status: accepted, 2026-12-02.

## Context

Agents read a site best as Markdown. The llms.txt convention (https://llmstxt.org) asks for `/llms.txt`: an H1 with the name, a blockquote summary, optional notes, sections of links with short descriptions and an `Optional` section. A full-text file (`/llms-full.txt`) is a common companion. We also want a clean Markdown copy of every published docs page next to its HTML page, so that the links in llms.txt can point to Markdown.

The site publishes pages from one list, `src/config/docs-map.ts`. `scripts/sync-docs.ts` applies the content rules (title from the H1, omitted sections, placeholder contact lines removed, relative links rewritten to site routes).

## Options

**starlight-llms-txt** (MIT, https://github.com/delucis/starlight-llms-txt). Its documentation says it generates `llms.txt`, `llms-full.txt` and `llms-small.txt` for a Starlight site and is configured in `astro.config`. Its pages do not say how the Markdown is produced and do not mention per-page Markdown copies. We did not install or run it.

**Own script** (about 150 lines, no dependency): `scripts/build-llms.ts` and `src/lib/llms.ts`.

## Decision

Own script. Reasons:

- The page list, the order, the titles and the content rules already exist once, in docs-map and `src/lib/docs-pages.ts`. A plugin would build its own view of the content collection, and the two could drift (for example a section that sync-docs omits).
- Per-page Markdown copies with absolute links are a requirement and are not part of what the plugin documents.
- The summary must not contradict the repository's `llms.txt`. The script reads it at build time. A plugin would need the text duplicated in configuration.
- A dependency is a supply-chain surface and has to be older than the seven day release-age rule. A small script has neither cost.
- The output is deterministic and covered by tests: structure, every link resolves to a generated file, every page title is in llms-full.txt.

## Consequences

- We maintain about 150 lines. The spec is short and stable.
- Revisit if the plugin documents per-page Markdown and reading from the same page list, or if the convention grows beyond what a script can follow.
