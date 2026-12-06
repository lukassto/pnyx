# @pnyx/app

The pnyx application layer: the operations behind the CLI and the MCP server, as services over ports.

Part of [pnyx](https://github.com/lukassto/pnyx): agent-made HTML slide decks with a synced speaker-notes page.

## Install

```sh
pnpm add @pnyx/app
```

## Use

This package is for the adapters of pnyx and for tools built on the same services. Every service takes a `deps` object of ports and returns a result value. `@pnyx/app/node` has `createNodeDeps` and the few real ports that the binaries add, `@pnyx/app/clients` the MCP client configs and `@pnyx/app/testing` in-memory fakes for tests.

```ts
import { validateService } from '@pnyx/app';
import { createNodeDeps } from '@pnyx/app/node';

const deps = createNodeDeps({
  root: process.cwd(),
  env: process.env,
  process,
  log: { step: () => undefined, warn: (text) => console.error(text) },
});
const result = await validateService(deps, { deck: 'deck.md', strict: false });
```

Browser features use optional peer dependencies that this package declares and loads: install them next to the CLI or the MCP server. The layering is explained in the [architecture](https://github.com/lukassto/pnyx/blob/main/docs/explanation/architecture.md).

## License

MIT. See `LICENSE`.
