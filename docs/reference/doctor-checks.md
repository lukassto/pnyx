# Doctor checks

This page is generated from the check table in `packages/app/src/services/doctor`. Do not edit it by hand. Every check has a stable id. The ids never change meaning and are never reused.

Run `pnyx doctor` for the warnings and failures and a count of what passed, `pnyx doctor --all` for every check, `pnyx doctor --json` for machine output (always every check) and `pnyx doctor --update-check` to also ask the npm registry once for a newer version. Each result is `ok`, `info`, `warn` or `fail`. A `fail` makes the exit code 1, the others do not. Warnings and failures come with a fix. The doctor never changes a file and never runs `npm audit signatures`. The agent checks run the `mcp list` command of each agent they find and start the pnyx MCP server for a moment. They need no network of their own.

## Environment

| Id | Checks | Results |
| --- | --- | --- |
| `node` | Node.js is at least 22.14, the range of the package engines. | ok, fail |
| `config` | The config file was found and is valid. | ok |
| `write` | The project folder accepts new files, and paths stay inside it. | ok, fail |
| `fonts` | The embedded fonts are present in the render package. | ok, fail |
| `render` | A built-in theme resolves, so the renderer works. | ok, fail |
| `serve.lan` | The config does not make the server listen on the network by default. | ok, warn |

## Project files

| Id | Checks | Results |
| --- | --- | --- |
| `watermark` | Shows whether the pnyx mark is drawn from the config, PNYX_WATERMARK and --no-watermark. It is information only. | info |
| `format.deck` | deck.md files carry a format version (schemaVersion, current 1). Older ones are read in memory and can be upgraded with `pnyx migrate`. Newer ones are refused. | ok, info, fail |
| `format.config` | pnyx.config.yaml files carry a format version (version, current 1). Older ones are read in memory and can be upgraded with `pnyx migrate`. Newer ones are refused. | ok, info, fail |
| `format.theme` | theme.pnyx files carry a format version (v, current 1). Older ones are read in memory and can be upgraded with `pnyx migrate`. Newer ones are refused. | ok, info, fail |
| `format.template` | template.pnyx files carry a format version (v, current 1). Older ones are read in memory and can be upgraded with `pnyx migrate`. Newer ones are refused. | ok, info, fail |
| `format.layout` | layout.pnyx files carry a format version (v, current 1). Older ones are read in memory and can be upgraded with `pnyx migrate`. Newer ones are refused. | ok, info, fail |
| `format.marks` | <deck>.marks.pnyx files carry a format version (v, current 1). Older ones are read in memory and can be upgraded with `pnyx migrate`. Newer ones are refused. | ok, info, fail |
| `format.file` | *.pnyx (batch, settings, named themes) files carry a format version (v, current 1). Older ones are read in memory and can be upgraded with `pnyx migrate`. Newer ones are refused. | ok, info, fail |
| `trust.decks` | The trust level of every deck, and whether the project has custom scripts. Custom trust lets a deck run its own code. | ok, info, warn |
| `build.versions` | The page that was built last was made by the renderer that is installed now. An older page keeps working, rebuild to get the new runtime. | ok, info |
| `serve.session` | No leftover `.pnyx/session.pnyx` from a server that no longer runs. | ok, info, warn |

## Install and provenance

| Id | Checks | Results |
| --- | --- | --- |
| `package.provenance` | Points at `npm audit signatures`, which checks the registry signatures and provenance. pnyx never runs it. | info |

## Agent setup

| Id | Checks | Results |
| --- | --- | --- |
| `skill.version` | An installed pnyx skill declares a CLI range (a `pnyx-cli` range comment in SKILL.md) that includes this version. | ok, info, warn |
| `mcp.config` | MCP client configs in the project that name the pnyx server: is the package pinned, and does the pin match the installed version. | ok, info, warn |
| `agents.found` | Which coding agents are on PATH (the list of `pnyx init`). Only files are looked at, nothing is started. | info |
| `agents.connected` | Every found agent that has a list command (`mcp list`) names pnyx. Agents without one cannot be confirmed. | ok, warn |
| `agents.server` | The pnyx MCP server of this install starts, answers initialize and lists its eight tools. It runs locally and sends nothing anywhere. | ok, fail |

## Optional tools

| Id | Checks | Results |
| --- | --- | --- |
| `playwright` | playwright-core is installed. It is needed for render, lint and PDF export. | ok, warn |
| `chromium` | A Chromium that Playwright can start is installed. | ok, warn |
| `playwright.env` | Which PLAYWRIGHT_* variables are set, because they change where Chromium is looked for. | ok, info |
| `pdf-lib` | The PDF library for outlines, notes, step pages and handouts in PDF export is installed. | ok, warn |
| `fontkit` | The font library for handouts with Cyrillic or other non-Latin text is installed. Latin handouts need only pdf-lib. | ok, warn |
| `mermaid` | Mermaid is installed. Decks with diagram slides need it, and Playwright, at build time. Built decks need neither. | ok, warn |
| `pptx` | The PowerPoint writer is part of pnyx, so export pptx needs only Playwright and a browser. | ok |
| `lint` | The browser lint package is installed. | ok, warn |
| `mcp` | The MCP server package is installed. | ok, warn |

## Opt-in check

| Id | Checks | Results |
| --- | --- | --- |
| `update` | With `--update-check` only: the newest version in the npm registry, one request, nothing sent but the package name. | ok, info |
