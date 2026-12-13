# Use pnyx with an AI agent

This page is generated from the client table of `@pnyx/mcp`. Do not edit it by hand.

pnyx reaches an agent in three ways: the CLI with `--json` when the agent has a shell, the MCP server when it has not, and the skill that teaches either path. Every client below can start the MCP server. Several also load the skill. All of them run the same core, so a deck behaves the same everywhere.

Run `npx @pnyx/cli init` once per machine to connect the agents it finds. It runs the add command of each agent itself and prints the snippets below for agents without a verified add command. With `--write`, or with a yes in a terminal, it edits the MCP config file of an agent instead: it shows the diff first, keeps a backup copy beside the file, changes only the pnyx entry and refuses a file it cannot parse. It never runs an add command that asks questions. `npx @pnyx/cli doctor` repeats the check at any time.

For a fast start run `npm install --global @pnyx/cli` first. `init` then registers `pnyx mcp`. Without it the agents start `npx -y @pnyx/cli mcp`, which checks the npm registry at every start.

Any other MCP client uses the [generic entry](#any-other-mcp-client), or run `npx @pnyx/cli mcp config generic`. A model or provider (DeepSeek, a local model, an LLM proxy) is configured in the agent, never in pnyx: pnyx calls no model and needs no key.

Aider has no entry here: its documentation describes no MCP client support. Use the CLI with `--json` from its shell instead.

## Check that it works

Load the server as the last lines of `pnyx init` say, which is a command of the agent for a running session or a new session. Then ask the agent: "List the pnyx tools." It should name `deck_templates`, `deck_new`, `deck_catalog`, `deck_get`, `deck_apply`, `deck_validate`, `deck_render`, `deck_build`. If it cannot, see [troubleshooting](#troubleshooting). `init` checks in three separate steps: the server of this install starts and lists its tools, the registered command itself starts as an MCP server, and the list command of the agent shows the entry. An agent with no list command is reported as not verified with the agent, because pnyx cannot look inside a running agent.

Pin the version in the config (`@pnyx/cli@<version>`) once you rely on it. Without a version, npx runs the latest release.

The skill ships inside `@pnyx/cli`. Run `npx @pnyx/cli skill install --agent <id>` to copy it into the skill folder of one agent: the folder in your home folder with `--scope user`, the folder of the project with `--scope project`. Without `--scope` it uses the project inside a pnyx project and your home folder elsewhere. `pnyx init --skill` does it for every agent it finds. To copy it by hand, take the folder `skills/pnyx` of the pnyx repository into one of the folders listed under each client. The plugin of Claude Code installs the skill and the server together.

## Claude Code

**Command.** Run in a terminal. Add --scope user for every project, --scope project to write .mcp.json.

```sh
claude mcp add --transport stdio pnyx -- npx -y @pnyx/cli mcp
```

**Project file.** .mcp.json in the project root

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

**Plugin.** Inside Claude Code. Installs the skill and the server together.

```sh
/plugin marketplace add lukassto/pnyx
/plugin install pnyx@pnyx
```

Skill folders: `.claude/skills/`, `~/.claude/skills/`.
Project instructions: CLAUDE.md (reads AGENTS.md only when no CLAUDE.md exists, so import it).

## Claude Desktop

**Config file.** macOS: ~/Library/Application Support/Claude/claude_desktop_config.json. Windows: %APPDATA%\Claude\claude_desktop_config.json. Restart the app after editing.

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

This client does not load agent skills from folders.

Not verified: The MCPB bundle install flow was not checked.

## OpenAI Codex

**Command.** Run in a terminal.

```sh
codex mcp add pnyx -- npx -y @pnyx/cli mcp
```

**Config file.** ~/.codex/config.toml, or .codex/config.toml in a trusted project

```toml
[mcp_servers.pnyx]
command = "npx"
args = ["-y", "@pnyx/cli", "mcp"]
```

Skill folders: `.agents/skills/`, `~/.agents/skills/`.
Project instructions: AGENTS.md.
Not verified: The old developers.openai.com address redirects here.

## VS Code with GitHub Copilot

**Workspace file.** .vscode/mcp.json in the workspace

```json
{
  "servers": {
    "pnyx": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

**Command.** Run in a terminal. Adds the server to your user profile.

```sh
code --add-mcp '{"name":"pnyx","type":"stdio","command":"npx","args":["-y","@pnyx/cli","mcp"]}'
```

**Install link.** Opens the install page in VS Code.

```text
vscode:mcp/install?%7B%22name%22%3A%22pnyx%22%2C%22type%22%3A%22stdio%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40pnyx%2Fcli%22%2C%22mcp%22%5D%7D
```

**README badge.** For a README. The image address is a shields.io badge, not an official asset.

```markdown
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_pnyx-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522pnyx%2522%252C%2522type%2522%253A%2522stdio%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540pnyx%252Fcli%2522%252C%2522mcp%2522%255D%257D)
```

Skill folders: `.github/skills/`, `.claude/skills/`, `.agents/skills/`.
Project instructions: AGENTS.md or .github/copilot-instructions.md.
Not verified: The user-profile mcp.json path and the badge image are not documented. The install link format is.

## Cursor

**Config file.** ~/.cursor/mcp.json for every project, .cursor/mcp.json for one project

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

**Install link.** Opens the install page in Cursor.

```text
cursor://anysphere.cursor-deeplink/mcp/install?name=pnyx&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBwbnl4L2NsaSIsIm1jcCJdfQ%3D%3D
```

Skill folders: `.cursor/skills/`, `.agents/skills/`.
Project instructions: AGENTS.md.
Not verified: The official pages could not be read, the shapes come from a search snippet of the install-links page and third-party sources.

## Windsurf

**Config file.** ~/.codeium/windsurf/mcp_config.json. Newer builds may read ~/.config/devin/mcp_config.json instead, use the "Open MCP config file" action of Cascade to see which.

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

Skill folders: `.devin/skills/`, `.agents/skills/`, `~/.config/devin/skills/`.
Project instructions: AGENTS.md.
Not verified: Two config files exist, check which one your build reads.

## Zed

**Settings.** settings.json, open it with the action "zed: open settings file"

```json
{
  "context_servers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ],
      "env": {}
    }
  }
}
```

Skill folders: `.agents/skills/`, `~/.agents/skills/`.
Project instructions: AGENTS.md.
Not verified: The settings file path per OS was not documented on the page.

## Gemini CLI

**Settings.** ~/.gemini/settings.json for every project, .gemini/settings.json for one project

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

**Command.** Run in a terminal. The argument order is taken from the usage line and was not run.

```sh
gemini mcp add -s user pnyx npx -y @pnyx/cli mcp
```

**Extension manifest.** gemini-extension.json at the root of the extension folder

```json
{
  "name": "pnyx",
  "version": "0.0.0",
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  },
  "contextFileName": "GEMINI.md"
}
```

Skill folders: `.gemini/skills/`, `.agents/skills/`, `~/.gemini/skills/`, `~/.agents/skills/`.
Project instructions: GEMINI.md.
Not verified: The "gemini mcp add" argument order was not run. The docs show a banner about Antigravity CLI replacing it for some plans.

## Hermes Agent

**Config file.** ~/.hermes/config.yaml. Run /reload mcp in a running session.

```yaml
mcp_servers:
  pnyx:
    command: "npx"
    args: ["-y", "@pnyx/cli", "mcp"]
```

**Command.** Run in a terminal. Composed from the command reference and not run.

```sh
hermes mcp add pnyx --command npx --args -y @pnyx/cli mcp
```

Skill folders: `.hermes/skills/`, `.agents/skills/`, `~/.hermes/skills/`.
Project instructions: AGENTS.md (first match wins after .hermes.md).
Not verified: The "hermes mcp add" line is composed from the command table and was not run. The desktop app config location is not documented.

## Cline

**Config file.** Cline CLI: ~/.cline/data/settings/cline_mcp_settings.json. In the editor extension use MCP Servers, Configure.

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ],
      "disabled": false
    }
  }
}
```

Skill folders: `.cline/skills/`, `.claude/skills/`, `~/.cline/skills/`.

Not verified: The editor extension file path is not documented, use its Configure button.

## Continue

**Config file.** .continue/mcpServers/pnyx.yaml in the workspace. MCP works in agent mode.

```yaml
name: "pnyx"
version: "0.0.1"
schema: "v1"
mcpServers:
  - name: "pnyx"
    type: "stdio"
    command: "npx"
    args: ["-y", "@pnyx/cli", "mcp"]
```

This client does not load agent skills from folders.

## Goose

**Config file.** ~/.config/goose/config.yaml, or run goose configure

```yaml
extensions:
  pnyx:
    name: "pnyx"
    type: "stdio"
    cmd: "npx"
    args: ["-y", "@pnyx/cli", "mcp"]
    enabled: true
    envs: {}
    timeout: 300
```

**Install link.** Opens the install page in Goose.

```text
goose://extension?cmd=npx&arg=-y&arg=%40pnyx%2Fcli&arg=mcp&id=pnyx&name=pnyx&description=Slide%20decks%20from%20structured%20data&timeout=300
```

Skill folders: `.agents/skills/`, `~/.agents/skills/`.
Project instructions: .goosehints.
Not verified: Only the macOS config path is documented.

## OpenCode

**Config file.** opencode.json in the project. The documented shape nests servers under mcp.servers, older versions put them directly under mcp.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "pnyx": {
        "type": "local",
        "command": [
          "npx",
          "-y",
          "@pnyx/cli",
          "mcp"
        ]
      }
    }
  }
}
```

Skill folders: `.opencode/skills/`, `.claude/skills/`, `.agents/skills/`.
Project instructions: AGENTS.md.
Not verified: The global config path was not documented. The server list shape differs between versions.

## JetBrains AI Assistant and Junie

**AI Assistant.** Settings, Tools, AI Assistant, Model Context Protocol (MCP), Add, paste the JSON.

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

**Junie.** .junie/mcp/mcp.json in the project, or ~/.junie/mcp/mcp.json for every project

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

This client does not load agent skills from folders.
Project instructions: .junie/guidelines.md.
Not verified: Whether env values are accepted in the AI Assistant dialog was not checked. Junie paths come from junie.jetbrains.com/docs/junie-cli-mcp-configuration.html.

## GitHub Copilot CLI

**Command.** Run in a terminal.

```sh
copilot mcp add pnyx -- npx -y @pnyx/cli mcp
```

**Config file.** ~/.copilot/mcp-config.json for every project (or $COPILOT_HOME/mcp-config.json), .mcp.json or .github/mcp.json in a project

```json
{
  "mcpServers": {
    "pnyx": {
      "type": "local",
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ],
      "tools": [
        "*"
      ]
    }
  }
}
```

Skill folders: `.github/skills/`, `.claude/skills/`, `.agents/skills/`, `~/.copilot/skills/`.
Project instructions: AGENTS.md or .github/copilot-instructions.md.
Not verified: Which skill folders the CLI itself reads is not stated, the folders listed come from the general Copilot skills page.

## Amp

**Command.** Run in a terminal.

```sh
amp mcp add pnyx -- npx -y @pnyx/cli mcp
```

**Settings.** ~/.config/amp/settings.json. Servers in .amp/settings.json of a project need approval first: amp mcp approve pnyx.

```json
{
  "amp.mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

Skill folders: `.agents/skills/`, `~/.config/agents/skills/`, `~/.agents/skills/`.
Project instructions: AGENTS.md.
Not verified: The settings path on Windows is not documented.

## Crush

**Config file.** The JSON form of the Crush configuration. The same page shows the crushrc form, which uses the "mcp add" command.

```json
{
  "mcp": {
    "pnyx": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

This client does not load agent skills from folders.

Not verified: The MCP page shows the JSON form without naming the file. The configuration page names the crushrc file and its paths, see https://crush.charm.land/configuration/index. Skill and instruction folders are not documented.

## Qwen Code

**Settings.** ~/.qwen/settings.json for every project, .qwen/settings.json for one project

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

Skill folders: `.qwen/skills/`, `.agents/skills/`, `~/.qwen/skills/`, `~/.agents/skills/`.
Project instructions: QWEN.md (the file name is configurable).
Not verified: The "qwen mcp add" command is not listed because the page does not say how arguments that start with a dash are passed. Whether AGENTS.md is read by default is not stated.

## Droid (Factory)

**Config file.** ~/.factory/mcp.json for every project, .factory/mcp.json in the project root

```json
{
  "mcpServers": {
    "pnyx": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

Skill folders: `.factory/skills/`, `.agents/skills/`, `~/.factory/skills/`, `~/.agents/skills/`.
Project instructions: AGENTS.md.
Not verified: The page shows an HTTP example, the stdio fields come from its field list. The "droid mcp add" command is not listed because its handling of dashes was not documented.

## Kimi CLI

**Command.** Run in a terminal.

```sh
kimi mcp add --transport stdio pnyx -- npx -y @pnyx/cli mcp
```

**Config file.** ~/.kimi/mcp.json, or another file with kimi --mcp-config-file <path>

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

Skill folders: `.kimi/skills/`, `.agents/skills/`, `~/.kimi/skills/`, `~/.agents/skills/`.
Project instructions: AGENTS.md.
Not verified: The location of the file on Windows and the lookup rules for AGENTS.md are not documented.

## Roo Code

**Project file.** .roo/mcp.json in the project root. For every project use Edit Global MCP in the MCP panel (mcp_settings.json).

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

Skill folders: `.roo/skills/`, `.agents/skills/`, `~/.roo/skills/`, `~/.agents/skills/`.
Project instructions: AGENTS.md in the workspace root.
Not verified: The path of the global mcp_settings.json per OS is not documented.

## Any other MCP client

**The facts.** What any MCP client needs to start the server.

```markdown
- Transport: stdio
- Command: npx
- Arguments: -y @pnyx/cli mcp
- Environment variables: none
- API key: none, pnyx calls no model
- Needs: Node 22.14 or newer
- Server name: pnyx
```

**Common JSON shape.** The shape most MCP clients read from their config file.

```json
{
  "mcpServers": {
    "pnyx": {
      "command": "npx",
      "args": [
        "-y",
        "@pnyx/cli",
        "mcp"
      ]
    }
  }
}
```

**If your tool differs.** What to change.

```markdown
Keep the command and the arguments. Change only the wrapper: another top-level key (for example `servers` or `context_servers`), another format (TOML or YAML), or a `type` field with the value `stdio`. A model or provider is set in the agent, never here.
```

Not verified: This is the common MCP shape, not the page of one product. Key names, file formats and paths differ per client, check the documentation of your tool.

## Troubleshooting

### The agent finds no pnyx tools

Restart the client fully. Run `npx -y @pnyx/cli mcp` in a terminal: it should wait for input without an error (stop it with Ctrl+C). Check `node --version`, pnyx needs Node 22.14 or newer.

### `spawn npx ENOENT` or "command not found"

Apps that start from the dock or the start menu do not see the PATH of your shell, which is how Node managers such as nvm work. Put the full path of `npx` into `command`, from `which npx` or `where npx`.

### `pnyx init` does not run an add command on Windows

Agents installed with npm are `.cmd` batch shims on Windows. Node cannot start those without a shell, and pnyx never builds a shell command line, so it does not start a `.cmd` or `.bat` file at all. `pnyx init` and `pnyx new --agent` say so in one line and show the exact command: run it in your own terminal. `pnyx doctor` marks the agent as "cannot run, shim", which is information and not a failure. The native installer of an agent usually provides an `.exe`, which pnyx starts directly. Names are looked up on `PATH` with the extensions of `PATHEXT`. An editor in `VISUAL` or `EDITOR` follows the same rule: a `.cmd` editor such as `code.cmd` is not started, Notepad opens instead, so use the `.exe` or set `EDITOR` to its full path.

### The first start is slow or fails

npx downloads the package once and then checks the registry at every start of the agent. Run `npm install --global @pnyx/cli` and then `pnyx init` again, so the agents start `pnyx mcp` directly. Behind a company registry set it first (`npm config set registry <url>`).

### `pnyx init` says a config file was not changed

The file could not be read as JSON, YAML or TOML, for example because it holds comments in a JSON file. pnyx leaves it as it is and prints the snippet to add by hand with `pnyx mcp config <id>`. Backups of files it did change are named `<file>.bak-<time>` and sit beside the file.

### `E_MCP_NO_BROWSER`

Slide images, the browser lint and PDF export need Chromium. Run `npx -y @pnyx/cli doctor` and run the install line it prints. Without a browser the other tools keep working.

### A path is refused as outside the root

The server works inside the folder the client started it in, or in `PNYX_MCP_ROOT`. Open the client in the project folder, or set the variable in the `env` of the server entry.

### The agent wants to change the theme or raise trust

That is by design. Both need your agreement, the agent then repeats the call with `allowThemeChange` or `confirmTrust`. `PNYX_MCP_MAX_TRUST` sets the highest level the server allows at all, and it is `strict` until you set it in the client config.

### `E_FILE_HEADER_EXPECTED` or `E_FILE_KIND_MISMATCH` in a theme, template or layout file

These files are `.pnyx` files and start with the two lines `pnyx: theme` (or `template`, `layout`) and `v: 1`. Add them. See [pnyx files](../reference/pnyx-files.md).

## What was verified

Each configuration shape was read on the official page named here, on the date given. `partial` means part of it could not be read or was not run, the section of the client says which part. See the [MCP tools reference](../reference/mcp-tools.md) for the tools.

| Client | Verified | Source | Read on |
| --- | --- | --- | --- |
| Claude Code | yes | https://code.claude.com/docs/en/mcp | 2026-12-02 |
| Claude Desktop | yes | https://modelcontextprotocol.io/docs/develop/connect-local-servers | 2026-12-02 |
| OpenAI Codex | yes | https://learn.chatgpt.com/docs/extend/mcp?surface=cli | 2026-12-02 |
| VS Code with GitHub Copilot | partial | https://code.visualstudio.com/docs/agents/reference/mcp-configuration | 2026-12-02 |
| Cursor | no | https://cursor.com/docs/mcp/install-links | 2026-12-02 |
| Windsurf | yes | https://docs.devin.ai/windsurf/plugins/cascade/mcp | 2026-12-02 |
| Zed | partial | https://zed.dev/docs/ai/mcp | 2026-12-02 |
| Gemini CLI | partial | https://geminicli.com/docs/tools/mcp-server/ | 2026-12-02 |
| Hermes Agent | partial | https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp | 2026-12-02 |
| Cline | partial | https://docs.cline.bot/mcp/configuring-mcp-servers | 2026-12-02 |
| Continue | yes | https://docs.continue.dev/customize/deep-dives/mcp | 2026-12-02 |
| Goose | yes | https://goose-docs.ai/docs/getting-started/using-extensions | 2026-12-02 |
| OpenCode | partial | https://opencode.ai/docs/mcp-servers/ | 2026-12-02 |
| JetBrains AI Assistant and Junie | partial | https://www.jetbrains.com/help/ai-assistant/mcp.html | 2026-12-02 |
| GitHub Copilot CLI | yes | https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers | 2026-12-02 |
| Amp | yes | https://ampcode.com/docs/customize/mcp | 2026-12-02 |
| Crush | partial | https://crush.charm.land/integrations/mcps | 2026-12-02 |
| Qwen Code | yes | https://qwenlm.github.io/qwen-code-docs/en/users/features/mcp/ | 2026-12-02 |
| Droid (Factory) | yes | https://docs.factory.com/cli/configuration/mcp | 2026-12-02 |
| Kimi CLI | yes | https://moonshotai.github.io/kimi-cli/en/customization/mcp.html | 2026-12-02 |
| Roo Code | yes | https://roocodeinc.github.io/Roo-Code/features/mcp/using-mcp-in-roo | 2026-12-02 |
| Any other MCP client | partial | https://modelcontextprotocol.io/docs/develop/connect-local-servers | 2026-12-02 |
