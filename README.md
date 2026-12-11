<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme-lockup-dark.svg">
    <img src="assets/readme-lockup-light.svg" alt="pnyx" width="240">
  </picture>
</p>

<p align="center"><b>Agent-made slide decks as one text file, with a synced speaker page.</b></p>

<p align="center">
  <a href="https://github.com/lukassto/pnyx/actions/workflows/ci.yml"><img src="https://github.com/lukassto/pnyx/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/@pnyx/cli"><img src="https://img.shields.io/npm/v/@pnyx/cli" alt="npm version of @pnyx/cli"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-black" alt="License: MIT"></a>
  <a href="https://lukassto.github.io/pnyx/"><img src="https://img.shields.io/badge/live_demo-GitHub_Pages-black" alt="Live demo on GitHub Pages"></a>
</p>

Live demo and docs: **<https://lukassto.github.io/pnyx/>**, with the [theme gallery](https://lukassto.github.io/pnyx/themes/).

pnyx (p-niks) lets an agent or a person write a presentation as structured data in a single `deck.md`. It checks the file against one schema and renders a self-contained HTML deck and a speaker page that stay in sync. One core serves a command line tool, an MCP server and an agent skill.

<p align="center">
  <picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/agent-demo-static.png"><img src="assets/agent-demo.webp" alt="A chat with an agent beside the rendered deck. The agent builds five slides, restyles them in a warm editorial look, adds a roadmap slide and makes the priorities appear one at a time. A scripted replay of a real workflow." width="960"></picture>
</p>

<p align="center"><sub>An illustration of the workflow, not a recording.</sub></p>

## Get started

Needs Node 22.14 or newer. `npx` runs pnyx without an install:

```sh
npx @pnyx/cli new my-talk
cd my-talk
npx @pnyx/cli dev
```

`new` asks three short questions and writes the deck folder. `dev` builds the deck, serves it and reloads on every save: open the Deck address for the slides and the Presenter address for notes, next slide and a timer. The [first deck tutorial](docs/tutorials/first-deck.md) walks through every step.

<p align="center">
  <picture><img src="assets/deck-and-speaker.webp" alt="The deck page on the left shows a section slide titled Why we review. The speaker page on the right shows the same slide, the next slide, the speaker notes, a timer and drawing tools." width="960"></picture>
</p>

### Install globally

```sh
npm install --global @pnyx/cli
pnyx --version
```

Then type `pnyx <command>` instead of `npx @pnyx/cli <command>`. More in [install pnyx](docs/how-to/install.md).

### Connect your agent

```sh
npx @pnyx/cli init
```

`init` finds the coding agents on your machine, adds the pnyx MCP server to each one after asking once, and checks that it answers. `--skill` also installs the agent skill, and `--write` edits the MCP config files directly after showing a diff. See [use pnyx with an AI agent](docs/how-to/use-with-agents.md).

### Optional: render and lint need a browser

PNG and PDF export, `render` and `lint` use Chromium through Playwright. Run `npx @pnyx/cli doctor`, which prints the install line, or `pnyx init --with-browser` after a global install. Everything else works without it, see [install pnyx](docs/how-to/install.md#what-is-optional).

## What you get

- Typed slides from one `deck.md`, checked against one schema.
- A synced speaker page with notes, note cues, the next slide and a timer.
- Themes and theme import, with a [gallery](https://lukassto.github.io/pnyx/themes/).
- Layers and motion, so points appear one at a time.
- Video and live demo slides, see [embed video and live demos](docs/how-to/embed-video-and-demos.md).
- An MCP server and an agent skill, so an agent builds and edits decks with typed operations.
- Safe by default: all text is escaped, Markdown allows no raw HTML, and links stay on https, mailto or relative.

## Where to go next

- [Documentation index](docs/README.md): tutorials, how-to guides, reference and explanation.
- [Build a deck with an agent](docs/tutorials/with-an-agent.md), [deck format reference](docs/reference/format.md) and [examples](examples/README.md).
- [Why pnyx exists](docs/explanation/why-pnyx.md), [architecture](docs/explanation/architecture.md), [AGENTS.md](AGENTS.md) and [CONTRIBUTING.md](CONTRIBUTING.md) if you work on the code.
- Published on npm: [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli), [`@pnyx/mcp`](https://www.npmjs.com/package/@pnyx/mcp), [`@pnyx/core`](https://www.npmjs.com/package/@pnyx/core).

## Licence

pnyx is open source under the [MIT License](LICENSE). Builds carry a small pnyx mark by default; `--no-watermark` switches it off, see [support pnyx](docs/how-to/support-pnyx.md). Your decks and content are yours, see [licensing](docs/explanation/licensing.md). The Pnyx is the hill in Athens where citizens gathered to hear speeches and vote: [about the name](docs/explanation/about-the-name.md).
