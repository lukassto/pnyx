# Documentation

pnyx renders agent-written decks to self-contained HTML with a synced speaker-notes page. These pages are grouped by what you want to do. The [glossary](glossary.md) defines the terms. Tutorials write `npx @pnyx/cli <command>`. The other pages write `pnyx <command>`, which is the same program after `npm install --global @pnyx/cli` or when you [run from a clone](how-to/install.md#run-from-a-clone).

## Where do I start?

- **You want to know why pnyx exists.** Read [Why pnyx](explanation/why-pnyx.md).
- **You want a deck now.** Follow [your first deck](tutorials/first-deck.md), or let an agent do it with [build a deck with an agent](tutorials/with-an-agent.md).
- **You compare tools.** Read [How pnyx compares](explanation/comparison.md).
- **You are an AI coding agent.** Read [Using pnyx as an AI coding agent](agents/README.md), then [agent safety](agents/safety.md), [denials](agents/denials.md) and [the pnyx skill](agents/skill.md). The repository root has [llms-agents.txt](../llms-agents.txt), the skill, the tools and the error codes in one file.
- **You maintain the repository.** Read [How releases work](how-to/release.md) and [Maintainer checklist for repository settings](how-to/repository-settings.md).

## Tutorials

- [Your first deck](tutorials/first-deck.md)
- [Build a deck with an agent](tutorials/with-an-agent.md)
- [Present your deck](tutorials/present-it.md)

## How-to guides

- [Install pnyx and run from a clone](how-to/install.md)
- [Use pnyx with an AI agent](how-to/use-with-agents.md)
- [Prompts for agents](how-to/prompts-for-agents.md)
- [Build a deck](how-to/build-a-deck.md)
- [Edit a deck](how-to/edit-a-deck.md)
- [Restyle a deck](how-to/restyle-a-deck.md)
- [Write a layout](how-to/write-a-layout.md)
- [Add animations](how-to/add-animations.md)
- [Add icons](how-to/add-icons.md)
- [Add charts, diagrams and framed screenshots](how-to/charts-and-diagrams.md)
- [Embed video and live demos](how-to/embed-video-and-demos.md)
- [Trust levels](how-to/trust-levels.md)
- [Lint a deck in the browser](how-to/lint-a-deck.md)
- [Present with the speaker page](how-to/present.md)
- [Present in a window of its own](how-to/present-in-a-window.md)
- [Mark up slides](how-to/mark-up-slides.md)
- [Export a deck](how-to/export.md)
- [Update pnyx](how-to/update.md), [migrate a deck](how-to/migrate-a-deck.md) and [roll back](how-to/roll-back.md)
- [How releases work and how to set them up](how-to/release.md)
- [Maintainer checklist for repository settings](how-to/repository-settings.md)
- [Support pnyx and switch the mark off](how-to/support-pnyx.md)

## Reference

`reference/` is the single source for the format, the CLI, the MCP tools and the themes. Pages marked generated come from the catalogs in the code, and `pnpm docs:drift` fails when they differ.

- [Deck format](reference/format.md), [slide types](reference/slide-types.md), [themes](reference/themes.md) and the [theme schema](reference/theme-schema.md)
- [CLI](reference/cli.md) (generated), its [doctor checks](reference/doctor-checks.md) (generated) the [dev server](reference/dev-server.md) and the [pnyx files](reference/pnyx-files.md)
- [MCP tools](reference/mcp-tools.md) (generated)
- [Error codes](reference/error-codes.md) (generated) and [lint rules](reference/lint-rules.md) (generated)
- [Keyboard](reference/keyboard.md), [presenter settings](reference/presenter-settings.md), [runtime contract](reference/runtime-contract.md) and [sync protocol](reference/sync-protocol.md)
- [Render API](reference/render-api.md)
- [Compatibility](reference/compatibility.md), [versions](reference/versions.md) and [what holds by setup](reference/guarantees.md)

## Explanation

- [Why pnyx](explanation/why-pnyx.md)
- [Architecture](explanation/architecture.md)
- [How pnyx compares](explanation/comparison.md)
- [Threat model](explanation/threat-model.md)
- [What we do not stop](explanation/what-we-do-not-stop.md)
- [Supply chain](explanation/supply-chain.md)
- [Upgrading](explanation/upgrading.md)
- [Licensing](explanation/licensing.md)
- [About the name](explanation/about-the-name.md)
- [How speaker note cues work](explanation/notes-cues.md)

## Examples

[Examples](../examples/README.md) lists the decks in `examples/`.

## Decisions

Each major choice has one record. The numbers are not contiguous: there are no records 0017 to 0019.

- [0001: TypeScript on Node](adr/0001-typescript-on-node.md)
- [0002: One deck.md file instead of YAML or MDX](adr/0002-deck-md-format.md)
- [0003: Zod as the schema source](adr/0003-zod-schema-source.md)
- [0004: Theming through CSS variables](adr/0004-theming-css-variables.md)
- [0005: Presenter sync through BroadcastChannel with an optional server](adr/0005-presenter-sync.md)
- [0006: An agent lint loop](adr/0006-agent-lint-loop.md)
- [0007: The MCP tool set](adr/0007-mcp-tool-set.md)
- [0008: Skill, CLI and MCP distribution](adr/0008-distribution.md)
- [0009: Safe rendering](adr/0009-safe-rendering.md)
- [0010: Dependency injection through factory functions](adr/0010-dependency-injection.md)
- [0011: A Result type for expected failures](adr/0011-result-type.md)
- [0012: Stable error codes and generated reference](adr/0012-error-codes.md)
- [0013: Schema version policy](adr/0013-schema-version-policy.md)
- [0014: The runtime ships as strings built from vanilla TypeScript](adr/0014-runtime-package-and-bundles.md)
- [0015: Dual transports and Lamport last-writer-wins sync](adr/0015-sync-transports-and-convergence.md)
- [0016: Builds, animation triggers, transitions and activation hooks in the runtime](adr/0016-slide-motion-builds-and-hooks.md)
- [0020: Embedded subset fonts](adr/0020-embedded-fonts.md)
- [0021: Own QR encoder](adr/0021-own-qr-encoder.md)
- [0022: Syntax highlighting through a port](adr/0022-highlighting-port.md)
- [0023: Content-Security-Policy for static pages](adr/0023-csp-static-pages.md)
- [0024: Measure in the browser, judge in Node](adr/0024-measure-in-browser-judge-in-node.md)
- [0025: Argument parsing with node:util parseArgs and one command table](adr/0025-cli-argument-parsing.md)
- [0026: pdf-lib for the PDF outline, notes and step pages](adr/0026-pdf-lib-for-pdf-post-processing.md)
- [0027: Optional peers loaded by name, and a local server with four checks](adr/0027-optional-peers-and-local-server.md)
- [0028: Own allowlist sanitizer for author HTML](adr/0028-html-sanitizer-allowlist.md)
- [0029: A logic-free template language for layouts](adr/0029-logic-free-layout-templates.md)
- [0030: Scoped author CSS with an own block parser](adr/0030-scoped-author-css.md)
- [0031: Lucide subset and local SVG icon packs](adr/0031-bundled-icon-set.md)
- [0032: The official TypeScript SDK, version 2, for the MCP server](adr/0032-mcp-sdk-and-zod.md)
- [0033: Client configurations come from one table](adr/0033-client-config-generators.md)
- [0034: MIT licence](adr/0034-mit-licence.md)
- [0037: The pnyx mark in render](adr/0037-watermark-in-render.md)
- [0038: Identification](adr/0038-identification-and-evidence.md)
- [0039: Presenter UX: views, marks, settings and dev editing](adr/0039-presenter-ux-marks-views-settings-editing.md)
- [0040: Updates are explicit, never automatic](adr/0040-updates-are-explicit.md)
- [0041: Compatibility policy](adr/0041-compatibility-policy.md)
- [0042: Format versioning for all files](adr/0042-format-versioning-for-all-files.md)
- [0043: Contract tests](adr/0043-contract-tests.md)
- [0044: Server transport and budgets](adr/0044-server-transport-and-budgets.md)
- [0045: Agent session guard](adr/0045-agent-session-guard.md)
- [0047: A free watermark switch](adr/0047-free-watermark-switch.md)
- [0048: Mirrored pointer, free marks and the look that travels](adr/0048-mirrored-pointer-free-marks-look.md)
- [0049: More settings, two tables](adr/0049-more-settings-two-tables.md)
- [0050: Size budgets come from measured sizes](adr/0050-size-budgets-from-measurements.md)
- [0051: Content slide scale, top anchoring and the step numeral class](adr/0051-content-slide-scale.md)
- [0052: Own PowerPoint and zip writers, and how the handout draws text](adr/0052-own-pptx-and-zip-writers-and-handout-text.md)
- [0053: Charts in pure SVG](adr/0053-charts-in-pure-svg.md)
- [0054: Diagrams with Mermaid at build time](adr/0054-diagrams-with-mermaid-at-build-time.md)
- [0055: Inline icons, image frames, code steps and slide language](adr/0055-inline-icons-frames-code-steps-slide-language.md)
- [0056: init connects agents, new creates decks](adr/0056-init-connects-agents-new-creates-decks.md)
- [0057: An application layer package between the adapters and the core](adr/0057-application-layer-package.md)
- [0058: Environment and design values live in two YAML files](adr/0058-yaml-config-for-environment-and-design-values.md)
- [0059: Two long-lived branches and releases by hand](adr/0059-next-and-main-branches-and-hand-releases.md)
- [0060: `pnyx present` shows the deck in an app window](adr/0060-present-in-an-app-window.md)
- [0061: Quiet deck controls](adr/0061-quiet-deck-controls.md)
- [0062: CI runs once per pull request in two tiers](adr/0062-ci-tiers-and-triggers.md)
- [0063: Video and demo slides with opt-in network access](adr/0063-video-and-demo-slides-with-opt-in-network.md)
