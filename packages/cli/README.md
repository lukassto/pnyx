<p align="center"><a href="https://lukassto.github.io/pnyx/"><img src="https://raw.githubusercontent.com/lukassto/pnyx/main/assets/readme-lockup-light.svg" alt="pnyx" width="480"></a></p>

<p align="center"><strong>Agent-made HTML slide decks with a synced speaker-notes page.</strong></p>

<p align="center">
  <a href="https://lukassto.github.io/pnyx/">Live demo</a> ·
  <a href="https://lukassto.github.io/pnyx/docs/">Documentation</a> ·
  <a href="https://lukassto.github.io/pnyx/themes/">Themes</a> ·
  <a href="https://github.com/lukassto/pnyx">GitHub</a>
</p>

pnyx lets an agent write a presentation as structured data and renders it to one self-contained HTML deck plus a speaker page that follows along. This package is the `pnyx` command: create, validate, build, present, lint and export decks.

## Quick start

```sh
npx @pnyx/cli new my-talk
cd my-talk
npx @pnyx/cli dev
```

Node 22.14 or newer. Nothing else is needed to write, validate and build decks.

## Install

```sh
npm install --global @pnyx/cli
pnpm add --global @pnyx/cli
```

Then type `pnyx <command>` instead of `npx @pnyx/cli <command>`.

## Connect your agent

```sh
npx @pnyx/cli init
```

`init` finds the coding agents on your machine and registers the pnyx MCP server with each. Add `--skill` to install the pnyx skill too, or `--write` to edit an agent's config file (diff shown, backup kept). See [use pnyx with an AI agent](https://github.com/lukassto/pnyx/blob/main/docs/how-to/use-with-agents.md).

## Commands

| Command | What it does |
| --- | --- |
| `new` | Create a deck folder. |
| `dev` | Build, serve and rebuild on every change. |
| `validate` | Check a deck against the schema and the semantic rules. |
| `build` | Build the deck and the speaker page. |
| `present` | Build, serve and show the deck in a window of its own. |
| `lint` | Check the deck and the rendered page. |
| `render` | Render a PNG per slide and an optional contact sheet. |
| `export pdf` | Export the deck as a PDF. |
| `theme list` | List built-in themes and theme files. |
| `doctor` | Check Node, the browser, optional packages and the install. |

Every command accepts `--json`. The full list is in the [CLI reference](https://github.com/lukassto/pnyx/blob/main/docs/reference/cli.md).

## Optional: a browser for render and lint

Lint, PNG and PDF export drive Chromium through Playwright. It is optional. Run `npx @pnyx/cli doctor` to see what is missing and the exact install line.

## The pnyx packages

| Package | What it is |
| --- | --- |
| [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli) | The `pnyx` command. Start here. |
| [`@pnyx/mcp`](https://www.npmjs.com/package/@pnyx/mcp) | The MCP server for agents, over stdio. |
| [`@pnyx/core`](https://www.npmjs.com/package/@pnyx/core) | Deck schema, parser, validation and operations. |
| [`@pnyx/app`](https://www.npmjs.com/package/@pnyx/app) | The services behind the CLI and the MCP server. |
| [`@pnyx/render`](https://www.npmjs.com/package/@pnyx/render) | Deck and theme to self-contained HTML. |
| [`@pnyx/runtime`](https://www.npmjs.com/package/@pnyx/runtime) | The browser code of the deck and speaker pages. |
| [`@pnyx/lint`](https://www.npmjs.com/package/@pnyx/lint) | Browser lint and screenshots with Playwright. |

## License

MIT. See [LICENSE](https://github.com/lukassto/pnyx/blob/main/LICENSE).
