<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme-card-dark.svg">
    <img src="assets/readme-card-light.svg" alt="pnyx (p-niks): agent-made slide decks as one text file, with a synced speaker page. A CLI, an MCP server and an agent skill." width="840">
  </picture>
</p>

<p align="center">
  <picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/agent-demo-static.png"><img src="assets/agent-demo.webp" alt="A chat with an agent beside the rendered deck. The agent builds five slides, restyles them in a warm editorial look, adds a roadmap slide and makes the priorities appear one at a time. A scripted replay of a real workflow." width="960"></picture>
</p>

<p align="center"><sub>An illustration of the workflow, not a recording.</sub></p>

An agent or a person writes a presentation as structured data in a single `deck.md`. pnyx checks it against one schema and renders a self-contained HTML deck and a speaker page that stay in sync. One core serves a command line tool, an MCP server and an agent skill.

**Live site:** [lukassto.github.io/pnyx](https://lukassto.github.io/pnyx/) with the [documentation](https://lukassto.github.io/pnyx/docs/) and the [theme gallery](https://lukassto.github.io/pnyx/themes/), where you can see decks in every look.

## Quick start

Needs Node 22.14 or newer. pnyx is published on npm as [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli), so `npx` runs it without an install.

```sh
npx @pnyx/cli new my-talk
cd my-talk
npx @pnyx/cli dev
```

`new` asks three short questions (title, what the talk is about, how it should look) and writes the deck folder. `dev` builds the deck, serves it and reloads on every save. `present` does the same and shows the deck in a window of its own, with no tabs and no address bar. To install the command for good, see [install pnyx](docs/how-to/install.md).

In a script or CI the same run takes flags and never asks: `npx @pnyx/cli new my-talk --yes --title "My talk"`.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/quickstart-dark.svg">
    <img src="assets/quickstart-light.svg" alt="Terminal output. The command npx @pnyx/cli new my-talk --yes --title Why decks are text prints the pnyx logo, then creates five files: deck.md, pnyx.config.yaml, AGENTS.md, .gitignore and assets, and prints the next steps. After cd my-talk, the command npx @pnyx/cli dev prints two addresses, Deck at http://127.0.0.1:4173/index.html and Presenter at http://127.0.0.1:4173/notes.html, each with a token in the address fragment." width="680">
  </picture>
</p>

Open the Deck address for the slides and the Presenter address for the speaker page: notes, next slide and a timer, in sync with the deck. The [first deck tutorial](docs/tutorials/first-deck.md) walks through every step. Decks can play a local video, show a YouTube or Vimeo video after a click and jump to a live demo with one key, see [embed video and live demos](docs/how-to/embed-video-and-demos.md).

<p align="center">
  <picture><img src="assets/deck-and-speaker.webp" alt="The deck page on the left shows a section slide titled Why we review. The speaker page on the right shows the same slide, the next slide, the speaker notes, a timer and drawing tools." width="960"></picture>
</p>

## Connect your agent

Run this once per machine:

```sh
npx @pnyx/cli init
```

`init` finds the coding agents on your machine, shows the command it would run for each, asks once and uses their own add commands. It then checks that the pnyx MCP server answers. After that, `new` ends with a short prompt for your agent and copies it to the clipboard. Any other MCP client works too, see [use pnyx with an AI agent](docs/how-to/use-with-agents.md) and [build a deck with an agent](docs/tutorials/with-an-agent.md).

## Where to go next

- [Documentation index](docs/README.md): tutorials, how-to guides, reference and explanation.
- [Build a deck with an agent](docs/tutorials/with-an-agent.md) and [use pnyx with an AI agent](docs/how-to/use-with-agents.md).
- [Deck format reference](docs/reference/format.md) and [examples](examples/README.md).
- [Why pnyx exists](docs/explanation/why-pnyx.md), [architecture](docs/explanation/architecture.md), [AGENTS.md](AGENTS.md) and [CONTRIBUTING.md](CONTRIBUTING.md) if you work on the code.

## Licence

pnyx is open source under the [MIT License](LICENSE). Builds carry a small pnyx mark by default; `--no-watermark` switches it off, see [support pnyx](docs/how-to/support-pnyx.md). Your decks and content are yours, see [licensing](docs/explanation/licensing.md).

The Pnyx is the hill in Athens where citizens gathered to hear speeches and vote: [about the name](docs/explanation/about-the-name.md).
