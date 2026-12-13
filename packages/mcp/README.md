<p align="center"><a href="https://lukassto.github.io/pnyx/"><img src="https://raw.githubusercontent.com/lukassto/pnyx/main/assets/readme-lockup-light.svg" alt="pnyx" width="320"></a></p>

**`@pnyx/mcp`**: The pnyx MCP server: tools, resources and prompts for agents that make slide decks, over stdio.

Part of [pnyx](https://lukassto.github.io/pnyx/): agent-made HTML slide decks with a synced speaker-notes page. Most people use [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli) (`npx @pnyx/cli new my-talk`). Agents and MCP clients use it directly, and it runs without the CLI installed.

## Install and use

Install with `npm install @pnyx/mcp`.

Start the server over stdio:

```sh
npx -y @pnyx/mcp
```

The same server starts with `npx -y @pnyx/cli mcp`. Client setup for each agent is in [use pnyx with an AI agent](https://github.com/lukassto/pnyx/blob/main/docs/how-to/use-with-agents.md).

See the [MCP tools reference](https://github.com/lukassto/pnyx/blob/main/docs/reference/mcp-tools.md) and the [documentation](https://lukassto.github.io/pnyx/docs/).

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
