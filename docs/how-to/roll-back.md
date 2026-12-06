# Roll back

Go back to an earlier pnyx version and, if you ran `pnyx migrate --write`, to the earlier files. Formats move forward only, and an older pnyx refuses a newer file, so both parts must match. See [compatibility](../reference/compatibility.md#roll-back).

## Pin the earlier version

- **Local dependency:** install the exact version and keep the lockfile, for example `pnpm add -D @pnyx/cli@0.1.0`.
- **npx:** use `npx -y @pnyx/cli@0.1.0 <command>`.
- **Global:** `npm install -g @pnyx/cli@0.1.0`.

## Restore the files

`pnyx migrate --write` left `<file>.bak-<UTC>` next to every file it changed. Copy the one you want back, for example:

```sh
cp deck.md.bak-20261202T153000Z deck.md
```

Then check that the older pnyx accepts it:

```sh
pnyx doctor
pnyx validate
```

## Pin the MCP server

Print the config of a client with the version in it:

```sh
pnyx mcp config claude-code --pin 0.1.0
```

Paste the snippet into the client's own config. With `--output <path>` pnyx saves the first snippet to a new file after you confirm on the terminal. It never overwrites and refuses settings and hook files of agents.

## Remove the MCP server

```sh
pnyx mcp config claude-code --remove
```

Prints the steps (`claude mcp remove pnyx` for Claude Code, and the entry to delete from the client's config). Nothing is changed for you. `pnyx doctor` lists leftovers.

## Built decks

A deck built by a newer pnyx still opens in any browser. Rebuild it with the older version if you want its runtime back.
