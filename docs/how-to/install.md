# Install pnyx

This page answers how to run pnyx, what gets installed, where it lands and how to remove it. To connect pnyx to an agent, see [use pnyx with an AI agent](use-with-agents.md).

pnyx is on npm as [`@pnyx/cli`](https://www.npmjs.com/package/@pnyx/cli). To work on pnyx itself, [run it from a clone](#run-from-a-clone).

## What do I need?

Node 22.14 or newer (`node --version`). Nothing else is needed to write, validate and build decks.

## How do I run it?

Run it with npx. Nothing is installed globally, and npx fetches `@pnyx/cli` into the npm cache on first use:

```sh
npx @pnyx/cli new my-talk
cd my-talk
npx @pnyx/cli validate
```

The tutorials write `npx @pnyx/cli <command>`, every other page writes `pnyx <command>`. That is the same program: after `npm install --global @pnyx/cli` you type `pnyx validate` instead of `npx @pnyx/cli validate`. Check the install with `pnyx --version`.

The agent configuration runs `npx -y @pnyx/cli mcp`, which starts the MCP server the same way. That form asks the npm registry at every start of the agent, so the first tool call can be slow. For a fast start install it once:

```sh
npm install --global @pnyx/cli
pnyx init
```

`pnyx init` registers `pnyx mcp` with the agents when the `pnyx` on PATH has the version that runs `init`, and `npx -y @pnyx/cli mcp` otherwise. It prints which one it chose. After an update run `pnyx init` again, so the agents keep starting the version you have.

Pin a version once you rely on it, for example `@pnyx/cli@0.2.0`. Without a version npx runs the latest release, which may change under you.

## Run from a clone

Use this to work on pnyx itself or to try a change. It runs pnyx from a clone of the repository. For everything else, the section on npx above is the normal way.

```sh
git clone https://github.com/lukassto/pnyx.git
cd pnyx
corepack enable
pnpm install
pnpm build
node packages/cli/dist/bin.js --version
```

`pnpm build` builds every package, so run it again after you pull. The program is `packages/cli/dist/bin.js`. To type `pnyx` in the same terminal, define an alias in the clone folder (a shell function works the same):

```sh
alias pnyx="node $PWD/packages/cli/dist/bin.js"
cd ..
pnyx new my-talk
```

Everything in the [tutorials](../tutorials/first-deck.md) then works as printed: where a page says `npx @pnyx/cli`, use `pnyx`. For an agent, use `node /path/to/pnyx/packages/cli/dist/bin.js mcp` as the command in the config, see [use pnyx with an AI agent](use-with-agents.md).

## What is optional?

Slide images, the browser lint and PNG or PDF export need Chromium, driven by Playwright. It is optional and not downloaded until you ask.

1. Run `npx -y @pnyx/cli doctor`. It says what is missing and prints the install line.
2. Run that line. It installs `playwright-core` and downloads Chromium, about 150 MB, into the Playwright cache of your user account (`~/Library/Caches/ms-playwright` on macOS, `~/.cache/ms-playwright` on Linux, `%USERPROFILE%\AppData\Local\ms-playwright` on Windows).

With a global install, `pnyx init --with-browser` does both steps for you: it runs `npm install --global playwright-core` and `playwright-core install chromium`, and it says so before it starts. In a terminal `init` asks once, and the default is no. With npx it only prints the commands, because there is no global place to install the package into.

To use a browser you already have, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its binary. Without a browser the other tools keep working and the tools that need one say so.

Decks with `diagram` slides other than plain flowcharts also need `mermaid` (optional, installed next to the CLI) next to Playwright, at build time only. A built deck needs neither, see [charts and diagrams](charts-and-diagrams.md). `doctor` checks for it.

## Where do the skill and plugin files go?

| Client | Where |
| --- | --- |
| Claude Code plugin | Claude Code copies the plugin into its own plugin cache. Install with `/plugin marketplace add lukassto/pnyx` and `/plugin install pnyx@pnyx`. |
| Skill from the package | `pnyx skill install --agent <id>` copies the skill that ships inside `@pnyx/cli` into the skill folder of the agent, such as `~/.claude/skills/pnyx` for Claude Code with `--scope user`. `pnyx init --skill` does it for every agent it finds. A record file `.pnyx-skill.json` next to the skill holds the version and a hash, so a later run can tell your edits from its own files. See [`skill install`](../reference/cli.md#skill-install). |
| Skill by hand | Copy the folder `skills/pnyx` of the repository into one of the skill folders listed for your client in [use pnyx with an AI agent](use-with-agents.md). |
| Claude Desktop bundle | Pack the `mcpb/` folder of the repository into a bundle and open it. Claude Desktop keeps an installed bundle in its own extension folder. |
| MCP config | One entry in the config file of the client, added by the agent's own add command. `pnyx init --write` edits the file instead, see [`init`](../reference/cli.md#init). It shows the diff, keeps a backup copy beside the file (`<file>.bak-<time>`) and changes only the pnyx entry. |

## How do I update?

- Global install: `npm install --global @pnyx/cli`, then `pnyx init` again and `pnyx skill install --agent <id>` for the skill.
- Pinned version: change the version in the config entry and restart the client.
- Unpinned: run `npx -y @pnyx/cli@latest mcp` once in a terminal (stop it with Ctrl+C), or delete the folders under `~/.npm/_npx` to make npx fetch again.
- Claude Code plugin: update the marketplace from the `/plugin` menu.
- The skill: run `pnyx skill install --agent <id>` again. It replaces its own files and refuses a folder you edited unless you pass `--force`. A skill copied by hand: copy the folder again.

## How do I uninstall?

1. Remove the entry from the config of the client, or run `claude mcp remove pnyx` in Claude Code, or `/plugin uninstall pnyx@pnyx` for the plugin.
2. Delete the skill folder (for example `~/.claude/skills/pnyx`), and the backup copies `<file>.bak-<time>` beside a config file that `init --write` edited, once you no longer need them.
3. Delete the folders under `~/.npm/_npx` that hold `@pnyx/cli`, or run `npm cache clean --force`.
4. Delete the Playwright cache folder named above, if nothing else uses it.

Your decks are plain files in your own folders and stay.

## What about corporate registries and offline use?

- **Registry mirror.** Set the registry for the scope in your `.npmrc`: `@pnyx:registry=https://<your-registry>/api/npm/<repo>/`. Artifactory, Nexus and similar mirrors work when they proxy the public npm registry for the `@pnyx` scope.
- **Offline after one run.** When the package is in the npm cache, `npx --offline -y @pnyx/cli@<version> mcp` starts without network. The version must be the one you ran before.

## What is never installed?

- No daemons, login items or background services. The MCP server runs while the client runs. `pnyx serve` runs only while you leave it open, and binds `127.0.0.1`.
- No analytics and no telemetry. The server makes no network connection.
- No install scripts: no package of pnyx runs code at install time.
- No edits to your agent settings or hooks. The only config file pnyx edits is the MCP config of an agent, only with `pnyx init --write` or a yes to the diff it shows, and only the pnyx entry, with a backup copy.
