<p align="center"><a href="https://lukassto.github.io/pnyx/"><img src="https://raw.githubusercontent.com/lukassto/pnyx/main/assets/readme-lockup-light.svg" alt="pnyx" width="320"></a></p>

**`@pnyx/core`**: Pure TypeScript core of pnyx: deck schema, deck.md parser and serializer, validation and atomic operations.

Part of [pnyx](https://lukassto.github.io/pnyx/): agent-made HTML slide decks with a synced speaker-notes page. Most people use [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli) (`npx @pnyx/cli new my-talk`). Tools that read or write decks in code use it directly. It has no file system and no DOM.

## Install and use

Install with `npm install @pnyx/core`.

```ts
import { readFileSync } from 'node:fs';
import { parseDeck } from '@pnyx/core';

const parsed = parseDeck(readFileSync('deck.md', 'utf8'));
if (parsed.ok) console.log(parsed.value.deck.slides.length);
```

See the [format reference](https://github.com/lukassto/pnyx/blob/main/docs/reference/format.md) and the [documentation](https://lukassto.github.io/pnyx/docs/).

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
