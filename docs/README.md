# Documentation

pnyx renders agent-written decks to self-contained HTML with a synced speaker-notes page. These pages are grouped by what you want to do. The [glossary](glossary.md) defines the terms. Tutorials write `npx @pnyx/cli <command>`. The other pages write `pnyx <command>`, which is the same program after `npm install --global @pnyx/cli` or when you [run from a clone](how-to/install.md#run-from-a-clone).

## Where do I start?

- **You want to know why pnyx exists.** Read [Why pnyx](explanation/why-pnyx.md).
- **You want a deck now.** Follow [your first deck](tutorials/first-deck.md), or let an agent do it with [build a deck with an agent](tutorials/with-an-agent.md).
- **You compare tools.** Read [How pnyx compares](explanation/comparison.md).
- **You are an AI coding agent.** Read [Using pnyx as an AI coding agent](agents/README.md), then [agent safety](agents/safety.md), [denials](agents/denials.md) and [the pnyx skill](agents/skill.md). The repository root has [llms-agents.txt](../llms-agents.txt), the skill, the slide types and the tools in one file.
- **You maintain the repository.** Read [How releases work](how-to/release.md) and [Maintainer checklist for repository settings](how-to/repository-settings.md).

## Tutorials

- [Your first deck](tutorials/first-deck.md)
- [Build a deck with an agent](tutorials/with-an-agent.md)
- [Present your deck](tutorials/present-it.md)

## How-to guides

Get started:

- [Install pnyx and run from a clone](how-to/install.md)
- [Use pnyx with an AI agent](how-to/use-with-agents.md) (generated)
- [Prompts for agents](how-to/prompts-for-agents.md)

Build and edit:

- [Build a deck](how-to/build-a-deck.md)
- [Edit a deck](how-to/edit-a-deck.md)
- [Add charts, diagrams and framed screenshots](how-to/charts-and-diagrams.md)
- [Embed video and live demos](how-to/embed-video-and-demos.md)
- [Add icons](how-to/add-icons.md)
- [Add animations](how-to/add-animations.md)
- [Build a free, creative deck](how-to/build-a-free-deck.md)

Style:

- [Restyle a deck](how-to/restyle-a-deck.md)
- [Import a theme from an existing deck](how-to/import-a-theme.md)
- [Write a layout](how-to/write-a-layout.md)
- [Start from the 3D journey template](how-to/start-from-the-3d-journey-template.md)
- [Start from the transitions template](how-to/start-from-the-transitions-template.md)
- [Start from the decision template](how-to/start-from-the-decision-template.md)
- [Make the deck fill the browser](how-to/fill-the-browser.md)

Present:

- [Present with the speaker page](how-to/present.md)
- [Present in a window of its own](how-to/present-in-a-window.md)
- [Save presenter layouts as files](how-to/save-presenter-layouts.md)
- [Mark up slides](how-to/mark-up-slides.md)

Export:

- [Export a deck](how-to/export.md)

Safety:

- [Trust levels](how-to/trust-levels.md)
- [Lint a deck in the browser](how-to/lint-a-deck.md)
- [Support pnyx and switch the mark off](how-to/support-pnyx.md)

Maintain:

- [Update pnyx](how-to/update.md), [migrate a deck](how-to/migrate-a-deck.md) and [roll back](how-to/roll-back.md)
- [How releases work and how to set them up](how-to/release.md)
- [Maintainer checklist for repository settings](how-to/repository-settings.md)

## Reference

`reference/` is the single source for the format, the CLI, the MCP tools and the themes. Pages marked generated come from the catalogs in the code, and `pnpm docs:drift` fails when they differ.

- [Deck format](reference/format.md), [slide types](reference/slide-types.md), the [stage](reference/stage.md), [themes](reference/themes.md) and the [theme schema](reference/theme-schema.md)
- [CLI](reference/cli.md) (generated), its [doctor checks](reference/doctor-checks.md) (generated), its [terminal output](reference/terminal-output.md), the [HTML sanitizer](reference/html-sanitizer.md) (generated), the [dev server](reference/dev-server.md) and the [pnyx files](reference/pnyx-files.md)
- [MCP tools](reference/mcp-tools.md) (generated)
- [Error codes](reference/error-codes.md) (generated) and [lint rules](reference/lint-rules.md) (generated)
- [Keyboard](reference/keyboard.md), [presenter settings](reference/presenter-settings.md), [runtime contract](reference/runtime-contract.md) and [sync protocol](reference/sync-protocol.md)
- [Render API](reference/render-api.md)
- [Compatibility](reference/compatibility.md), [versions](reference/versions.md) and [what holds by setup](reference/guarantees.md)

## Explanation

- [Why pnyx](explanation/why-pnyx.md)
- [How pnyx compares](explanation/comparison.md)
- [Architecture](explanation/architecture.md)
- [Design decisions](explanation/design-decisions.md)
- [Threat model](explanation/threat-model.md)
- [What we do not stop](explanation/what-we-do-not-stop.md)
- [Supply chain](explanation/supply-chain.md)
- [Upgrading](explanation/upgrading.md)
- [Licensing](explanation/licensing.md)
- [About the name](explanation/about-the-name.md)
- [How speaker note cues work](explanation/notes-cues.md)
- [How the speaker page is built](explanation/speaker-page-modules.md)
- [Speaker page design](explanation/speaker-page-design.md)
- [Glossary](glossary.md)

## For agents

- [Using pnyx as an AI coding agent](agents/README.md)
- [Agent safety](agents/safety.md)
- [Denials](agents/denials.md)
- [The pnyx skill](agents/skill.md)

## Examples

[Examples](../examples/README.md) lists the decks in `examples/`.
