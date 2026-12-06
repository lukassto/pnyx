# @pnyx/cli

The pnyx command line: validate, build, serve, lint, render and export decks. A thin adapter over `@pnyx/app`.

Part of [pnyx](https://github.com/lukassto/pnyx): agent-made HTML slide decks with a synced speaker-notes page.

## Install

```sh
pnpm add @pnyx/cli
```

## Use

```sh
npx -y @pnyx/cli new my-talk
cd my-talk
npx @pnyx/cli build
```

The command is `pnyx`. Lint, diagram drawing and PDF export use optional peer dependencies; `pnyx doctor` prints the exact install line when one is missing.

## Documentation

See [reference/cli.md](https://github.com/lukassto/pnyx/blob/main/docs/reference/cli.md) and the [documentation index](https://github.com/lukassto/pnyx/blob/main/docs/README.md).

## License

MIT. See `LICENSE`.
