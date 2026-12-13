<p align="center"><a href="https://lukassto.github.io/pnyx/"><img src="https://raw.githubusercontent.com/lukassto/pnyx/main/assets/readme-lockup-light.svg" alt="pnyx" width="320"></a></p>

**`@pnyx/render`**: Renders a pnyx deck and a theme to self-contained HTML: slide renderers, theme compiler, fonts, QR codes and CSP.

Part of [pnyx](https://lukassto.github.io/pnyx/): agent-made HTML slide decks with a synced speaker-notes page. Most people use [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli) (`npx @pnyx/cli new my-talk`). Build tools and hosts that turn a deck into pages use it directly. It is pure: no files, no DOM, no clock.

## Install and use

Install with `npm install @pnyx/render @pnyx/core`.

```ts
import { readFileSync } from 'node:fs';
import { parseDeck } from '@pnyx/core';
import { renderDeck, resolveTheme } from '@pnyx/render';
const parsed = parseDeck(readFileSync('deck.md', 'utf8'));
const theme = resolveTheme('cyan-mint');
if (parsed.ok && theme.ok) {
  const out = renderDeck({ deck: parsed.value.deck, theme: theme.value });
  if (out.ok) console.log(out.value.files.map((f) => f.path));
}
```

See the [Render API reference](https://github.com/lukassto/pnyx/blob/main/docs/reference/render-api.md) and the [documentation](https://lukassto.github.io/pnyx/docs/).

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
