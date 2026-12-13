<p align="center"><a href="https://lukassto.github.io/pnyx/"><img src="https://raw.githubusercontent.com/lukassto/pnyx/main/assets/readme-lockup-light.svg" alt="pnyx" width="320"></a></p>

**`@pnyx/lint`**: Browser lint, screenshots and contact sheets for pnyx decks: measures in Chromium, judges in Node.

Part of [pnyx](https://lukassto.github.io/pnyx/): agent-made HTML slide decks with a synced speaker-notes page. Most people use [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli) (`npx @pnyx/cli new my-talk`). Tools that check rendered decks use it directly. The CLI calls it for `pnyx lint` and `pnyx render`.

## Install and use

Install with `npm install @pnyx/lint playwright-core`.

`playwright-core` is an optional peer dependency and Chromium must be installed.

```ts
import { createBrowserLint, createNodeFs, createPlaywrightPort } from '@pnyx/lint';

const browser = createPlaywrightPort({ env: process.env });
const lint = createBrowserLint({ browser, fs: createNodeFs() });
// const report = await lint.lintDeck(renderOutput);
await browser.close();
```

See the [guide to linting a deck](https://github.com/lukassto/pnyx/blob/main/docs/how-to/lint-a-deck.md) and the [documentation](https://lukassto.github.io/pnyx/docs/).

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
