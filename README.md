<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/readme-lockup-dark.svg">
    <img src="assets/readme-lockup-light.svg" alt="pnyx" width="480">
  </picture>
</p>

<p align="center"><b>Agent-made slide decks as one text file, with a synced speaker page.</b></p>

<p align="center">
  <a href="https://lukassto.github.io/pnyx/">Live demo</a> &nbsp;·&nbsp;
  <a href="https://lukassto.github.io/pnyx/docs/">Documentation</a> &nbsp;·&nbsp;
  <a href="https://lukassto.github.io/pnyx/themes/">Themes</a> &nbsp;·&nbsp;
  <a href="https://www.npmjs.com/package/@pnyx/cli">npm</a>
</p>

pnyx (p-niks) lets an agent or a person write a presentation as structured data in a single `deck.md`. It checks the file against one schema and renders a self-contained HTML deck and a speaker page that stay in sync. One core serves a command line tool, an MCP server and an agent skill.

<p align="center">
  <picture><img src="assets/readme-showcase.svg" alt="An animated preview of a deck made with pnyx in a browser window: a title slide with a gradient headline, a four step flow with a travelling dot, a deck.md code slide with a moving highlight and notes, a numbers slide with growing bars and a line chart, and a closing slide with a Go live button and a scan code. A progress bar, a slide counter and do, ask and point cue chips change below the slides." width="860"></picture>
</p>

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

## About the name

Say **"p-niks"**, in IPA `/ˈpnɪks/`, one syllable with the p pronounced. In ancient Greek it was `[pnýks]`.

The Pnyx (Greek Πνύξ) is the hill in Athens where citizens gathered to hear speeches and vote. Speakers stepped onto a stone platform, the bema, and addressed the assembly. pnyx the tool gets a speaker onto that platform with a deck and the notes to go with it. More in [about the name](docs/explanation/about-the-name.md).

## Licence

pnyx is open source under the [MIT License](LICENSE). Builds carry a small pnyx mark by default; `--no-watermark` switches it off, see [support pnyx](docs/how-to/support-pnyx.md). Your decks and content are yours, see [licensing](docs/explanation/licensing.md). The Pnyx is the hill in Athens where citizens gathered to hear speeches and vote: [about the name](docs/explanation/about-the-name.md).
