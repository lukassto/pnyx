# Update pnyx

pnyx never updates itself. You ask whether a newer version exists, read what changed, and run the command it prints. Why: [upgrading](../explanation/upgrading.md).

## Check for a newer version

```sh
pnyx update --check
```

One request to the npm registry. With `--check` it prints one line and exits 0 whether or not a newer version exists, because a newer version is not an error. A script reads `data.newer` from `--json`. The exit code is 1 only when the registry cannot be asked. Add `--json` for `{ installed, latest, newer, tags, install, commands, changelog }`.

## Read what changed

```sh
pnyx update --changelog
```

Shows the changelog sections between your version and the latest. Entries that mention security, a vulnerability, a CVE or an advisory are marked.

## Run the command it prints

The command depends on how pnyx was installed, which pnyx detects from the path of the running script:

| Install | Command |
| --- | --- |
| npx | `npx -y @pnyx/cli@<version> <command>`, and pin the version in the MCP client config |
| Local dev dependency | `pnpm add -D @pnyx/cli@<version>`, or `npm install -D`, `yarn add -D`, `bun add -d`, by the lockfile of the project |
| Global | `npm install -g @pnyx/cli@<version>` |
| Claude Code plugin | `claude plugin update pnyx`, then `pnyx doctor` |
| MCP bundle | download the bundle for that version from the releases page |

A wrong guess changes only the advice text.

## Check afterwards

```sh
pnyx --version
pnyx doctor
pnyx migrate --check
```

`doctor` flags a skill or MCP pin that does not match the installed version. `migrate --check` exits 3 when a file is on an older format, see [migrate a deck](migrate-a-deck.md). If something went wrong, [roll back](roll-back.md).

## Notes

- `pnyx doctor --update-check` does the same registry request as part of the doctor.
- An agent session may run `pnyx update --check` but not `pnyx update` without `--check`, see [agent denials](../agents/denials.md).
- The MCP server pin is set with `pnyx mcp config <client> --pin <version>`, see [roll back](roll-back.md#pin-the-mcp-server).
