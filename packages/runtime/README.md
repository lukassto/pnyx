<p align="center"><a href="https://lukassto.github.io/pnyx/"><img src="https://raw.githubusercontent.com/lukassto/pnyx/main/assets/readme-lockup-light.svg" alt="pnyx" width="320"></a></p>

**`@pnyx/runtime`**: Browser runtime of pnyx: the deck page, the speaker-notes page and their synced presenter features, shipped as strings.

Part of [pnyx](https://lukassto.github.io/pnyx/): agent-made HTML slide decks with a synced speaker-notes page. Most people use [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli) (`npx @pnyx/cli new my-talk`). Only the renderer needs it directly, or anyone who embeds or inspects the page scripts.

## Install and use

Install with `npm install @pnyx/runtime`.

```ts
import { DECK_RUNTIME_JS, uiMessages } from '@pnyx/runtime';

console.log(DECK_RUNTIME_JS.length, uiMessages('en'));
```

See the [Runtime contract](https://github.com/lukassto/pnyx/blob/main/docs/reference/runtime-contract.md) and the [documentation](https://lukassto.github.io/pnyx/docs/).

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
