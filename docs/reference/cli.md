# CLI reference

The `pnyx` command from `@pnyx/cli`. This page is generated from the command table. Do not edit it by hand.

## Conventions

- Every command accepts `--json`. Stdout then holds one compact JSON document and nothing else, with `--pretty` indented. Progress and messages go to stderr, data goes to stdout. JSON never contains escape sequences.
- The JSON shape is `{ "ok": true, "command", "data", "warnings" }` on success and `{ "ok": false, "command", "errors", "warnings" }` on failure. Each problem has `severity`, `code`, `message`, `path`, and `slide`, `line` and `fix` when known. Codes are stable, see [error codes](error-codes.md) and the CLI codes below.
- Names in `data` follow one rule. A list of files is `files`, each entry `{ "path", "bytes" }`. A list of things is the plural noun (`slides`, `problems`). A count is the noun with `Count` (`slideCount`, `pageCount`, `wordCount`). A single written file is `file`. `bytes` is a size.
- Paths are relative to the working folder and must stay inside the project folder. The project folder is the folder of `pnyx.config.yaml`, found by walking up, or the working folder.
- `-` means stdout for the output of `export notes`, `export script` and `export pdf` (`-o -`, not with `--json`) and stdin for the batch of `apply -`. Anywhere else `-o -` is a usage error.
- Colour: `--color` forces it and `--no-color` removes it. Otherwise a non-empty `NO_COLOR` or `TERM=dumb` removes it, `FORCE_COLOR` or `CLICOLOR_FORCE` (not 0) forces it, and without those it is on when the stream is a terminal. Messages go to stderr, so that is the stream that counts.
- Questions are asked only on a terminal. `--no-input` (or `PNYX_INPUT=false`), CI (`CI` is set) and agent sessions turn them off: the command then uses its defaults or fails with the flag that answers the question, such as `--yes`.
- An unknown command, subcommand or option exits 2 and names the nearest one when it is within two edits. `pnyx help <command>` shows the help of a command. `pnyx` alone shows the logo and the commands.
- The banner shows on `pnyx init`, `pnyx new` and `pnyx` with no arguments only, at most once per run, never with `--json`, `--quiet`, `--no-banner`, `PNYX_BANNER=false`, in CI, in an agent session, without a terminal or with `TERM=dumb`. The first command in a terminal tab gets the three-row banner, later ones one line. `NO_COLOR`, `--no-animation` and `--ascii` print it without the short reveal. What else changes on a terminal, and what stays the same in a pipe, is in [terminal output](terminal-output.md).
- `--verbose` or `PNYX_VERBOSE=1` prints stack traces of unexpected errors and the run time. Without it an unexpected error is one line with the address for a report. Ctrl+C prints `Interrupted.` and stops the command, a second Ctrl+C leaves at once.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Success. Warnings may be printed. |
| 1 | A runtime failure, such as an unreadable file, an unreachable registry or a failed export. Also every code that has no class of its own. |
| 2 | Wrong command line, value or config: an unknown command or option, a bad number or range, a folder or name that does not exist. |
| 3 | The deck, a template or a data file is invalid, or the lint gate stopped the build. |
| 4 | An optional tool is missing: Playwright, a browser, pdf-lib, `@pnyx/lint` or `@pnyx/mcp`. |
| 5 | A path left the project folder, directly or through a link. |

## Commands

- [`new`](#new)
- [`init`](#init)
- [`skill install`](#skill-install)
- [`validate`](#validate)
- [`build`](#build)
- [`dev`](#dev)
- [`present`](#present)
- [`serve`](#serve)
- [`lint`](#lint)
- [`render`](#render)
- [`export pdf`](#export-pdf), [`export png`](#export-png), [`export notes`](#export-notes), [`export script`](#export-script), [`export handout`](#export-handout), [`export pptx`](#export-pptx), [`export bundle`](#export-bundle)
- [`template list`](#template-list), [`template show`](#template-show), [`template save`](#template-save), [`template apply`](#template-apply)
- [`theme list`](#theme-list), [`theme show`](#theme-show), [`theme apply`](#theme-apply), [`theme new`](#theme-new), [`theme import`](#theme-import)
- [`apply`](#apply)
- [`layout list`](#layout-list), [`layout show`](#layout-show), [`layout new`](#layout-new)
- [`component new`](#component-new)
- [`icons add`](#icons-add)
- [`schema`](#schema)
- [`doctor`](#doctor)
- [`mcp`](#mcp), [`mcp config`](#mcp-config)
- [`update`](#update)
- [`migrate`](#migrate)
- [`completion`](#completion)
- [`diff`](#diff)
- [`recipes`](#recipes)
- [`scene check`](#scene-check)

### new

Create a deck folder, with a few questions in a terminal.

In a terminal it asks three short questions: the title, what the talk is about (the request) and how it should look. Every question has a flag, and a run without a terminal, in CI or in an agent session never asks. It writes deck.md with your words under brief, pnyx.config.yaml, AGENTS.md, .gitignore and an assets folder, then prints a short prompt for any coding agent opened in that folder. In a terminal it also copies the prompt to the clipboard when a clipboard tool exists. Only --agent starts an agent for you. To connect your agents to pnyx, run pnyx init once.

```text
pnyx new [name] [options]
```

| Argument | Meaning |
| --- | --- |
| `[name]` | Folder to create the deck in. Default: made from the title, else my-talk. |

| Option | Meaning |
| --- | --- |
| `--title <text>` | Deck title. Left out, the agent can name the talk. |
| `--request <text\|@file\|->` | What the talk is about, in your own words, stored as brief.request. @file reads a file of the project, - reads stdin. |
| `--look <theme\|text>` | A built-in theme, a saved template or a few words about the look. Default: the agent decides. |
| `--agent <name>` | Start this agent in the new folder with the prompt: claude, codex, gemini, hermes or opencode. Default: no agent is started. |
| `-y`, `--yes` | Accept every default and ask nothing. |
| `--no-launch` | With --agent: do not start the agent, only print the command. |
| `--template <name>` | Template to start from. Default: blank (a title and a closing slide). empty is one title slide and nothing else, talk is a short sample talk, world-journey is a flight through a 3D city with a script (trust custom). |
| `--theme <name>` | Built-in theme for the deck, like --look <theme>. |
| `--eject` | Copy the theme to theme.pnyx so you can edit it. |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ dir, template, files: [{ path, bytes }], title, lang, look, agent, handoff }`.

```sh
pnyx new
pnyx new my-talk --yes --title "My talk"
pnyx new --title "Q3 review" --request @brief.md --look warm-editorial --agent claude
```

### init

Connect the agents on this machine to pnyx. Run it once.

One-time setup per machine. It finds the coding agents on PATH (Claude Code, Codex, Gemini CLI, Hermes, OpenCode, VS Code, Cursor, Copilot CLI, Amp, Kimi CLI, Qwen Code, Droid), shows the exact command it would run for each, asks once and then runs the add command of each agent itself. It never runs an add command that asks questions. Where an agent has no documented, verified add command, it prints the snippet of `pnyx mcp config <id>` and says so, or, with --write or a yes in a terminal, edits the MCP config file of that agent: it shows the diff first, keeps a backup copy beside the file, changes only the pnyx entry, keeps every other key and comment, and refuses a file it cannot parse. With --write this also replaces the add command of an agent that has a documented file (Codex, Gemini CLI, Hermes, Cursor, Qwen Code). The agents are given `pnyx mcp` when a `pnyx` of this version is on PATH, otherwise `npx -y @pnyx/cli mcp`, which checks the npm registry at every start, so `npm install --global @pnyx/cli` is recommended. Afterwards it checks in three separate steps: the server of this install starts and lists the eight tools, the registered command itself starts as an MCP server and lists them, and every agent with a list command shows the entry. An agent with no list command is reported as not verified with the agent. It then offers to install the skill (--skill, --no-skill, see `pnyx skill install`) and the browser for render and lint (--with-browser: Playwright and Chromium, about 150 MB, only for a global install), and ends with the command that makes each agent load pnyx. The same check runs in `pnyx doctor`. On Windows an agent installed with npm is a `.cmd` batch shim. pnyx never starts a `.cmd` or `.bat` file: init and doctor say in one line that the agent is a shim and show the command to run in your own terminal, and doctor marks the check as "cannot run, shim" without failing. The native installer of the agent usually provides an `.exe`, which starts directly. Running it again reports "already connected". No question is asked without a terminal, in CI or in an agent session unless --yes is given, and an agent session may only use --dry-run. Use `pnyx new` to create a deck.

```text
pnyx init [options]
```

| Option | Meaning |
| --- | --- |
| `--agent <id>` | Only this agent: claude-code, codex, gemini, hermes, opencode, vscode, cursor, copilot-cli, amp, kimi, qwen or droid. |
| `-y`, `--yes` | Connect without asking, for a run without a terminal. |
| `--dry-run` | Print what was found and the commands, change nothing. Allowed in an agent session. |
| `--write` | Edit the MCP config file of every found agent that has a documented one, instead of running its add command. Shows the diff, keeps a backup, needs --yes or a yes in a terminal. |
| `--skill` | Install the pnyx skill into the user skill folder of each found agent without asking. |
| `--no-skill` | Do not offer the skill. |
| `--with-browser` | Install playwright-core and Chromium (about 150 MB, into your Playwright cache) for render and lint. Runs npm only for a global install of pnyx, otherwise prints the commands. |
| `--remove` | Disconnect: run the agent's own remove command, or print the steps by hand. |

With `--json`, `data` is `{ mode, missing, plan: [{ id, label, command }], command: { line, source }, notes, outcomes: [{ id, label, status, command, detail, file, diff, backup }], confirmed, asked, server: { ok, toolCount, detail }, registeredCommand: { command, check }, registered: [{ id, label, registered, file }], skill: [{ id, label, status, path, detail }], browser: { status, detail }, reload: [{ id, label, command }] }`.

```sh
pnyx init
pnyx init --dry-run
pnyx init --agent claude-code --yes
pnyx init --write --skill
pnyx init --remove
```

### skill install

Copy the pnyx skill into the skill folder of an agent.

The skill ships inside the npm package, so this needs no network and no clone of the repository. It copies the files into the skill folder that the agent documents: the user folder (such as ~/.claude/skills) for every project, or the project folder (such as .claude/skills). By default the project scope is used inside a pnyx project and the user scope elsewhere. A record file next to the skill holds the version and a hash. A folder that pnyx did not install, or that was edited since, is replaced only with --force. Running it again with the same skill changes nothing. An agent session may only use --dry-run. Claude Code can also install skill and server together with the plugin, see docs/how-to/use-with-agents.md.

```text
pnyx skill install [options]
```

| Option | Meaning |
| --- | --- |
| `--agent <name>` | The agent: an id of `pnyx mcp config`, or the command name such as claude. Required. |
| `--scope <user\|project>` | user: the skill folder in your home folder. project: the folder in this project. |
| `--force` | Replace a skill folder that pnyx did not install. |
| `--dry-run` | Say what would be copied, change nothing. |

With `--json`, `data` is `{ agent, label, scope, path, fileCount, status, hash }`.

```sh
pnyx skill install --agent claude-code
pnyx skill install --agent codex --scope project
pnyx skill install --agent claude --dry-run
```

### validate

Check a deck against the schema and the semantic rules.

Reads the deck and writes nothing. Reports every problem with slide, field path, code and fix. Unknown fields are errors. A deck with schema errors is still checked for missing images, and each missing image is reported once for every slide that uses it.

```text
pnyx validate [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--strict` | Treat warnings as errors. |

With `--json`, `data` is `{ file, title, lang, theme, slides: [{ index, id, type, title }], warnings }`.

```sh
pnyx validate --json
```

### build

Build the deck and the speaker page.

Writes index.html, notes.html and the assets, copies the images the deck uses and runs the lint gate.

```text
pnyx build [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `-o`, `--output <dir>` | Folder for the build output. Default dist. Env: `PNYX_OUTPUT`. |
| `--single-file` | One self-contained page per file. Env: `PNYX_SINGLE_FILE`. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--no-lint` | Skip the lint gate: the browser lint and the check for sample text. Env: PNYX_LINT=false. Config: lint. |
| `--aspect <shape>` | Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config. |
| `--scale <n>` | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |
| `--accept-network <hosts>` | Hosts the deck may load content from: youtube, vimeo or exact origins such as https://example.org, separated by commas (plain http only for this computer). No wildcards. Default: none. Env: PNYX_ACCEPT_NETWORK. Config: network.accept (presets only, a project file may not name origins). |
| `--trust <level>` | Free mode: build at this trust level, strict, extended or custom, without a grant in the deck, and cap a deck that asks for more. Fit, density and word limits become warnings above strict. Refused in an agent session. Env: PNYX_TRUST. Config: trust.default (strict or extended in a project file). |

With `--json`, `data` is `{ output, files: [{ path, bytes }], lint, slideCount, network: { accepted, unused, blocked } }`.

```sh
pnyx build deck.md -o dist
pnyx build --single-file
```

### dev

Build, serve and rebuild on every change.

Serves on 127.0.0.1 (--port, default 4173 or serve.port of the config, is an error when it is taken) and reloads the page after each successful rebuild. After each build it prints one line per lint finding with the slide id and the fix. A failed rebuild shows a toast and keeps the last build.

```text
pnyx dev [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--port <number>` | Port to listen on. Default 4173. Env: `PNYX_PORT`. |
| `--host <name>` | Host name in the printed URLs: 127.0.0.1 (default) or localhost. The server always listens on the loopback address only. |
| `--open` | Open the speaker page in the default browser once the server runs. |
| `--no-lint` | Skip the browser lint on each rebuild. The deck checks still run. Env: PNYX_LINT=false. Config: lint. |
| `-o`, `--output <dir>` | Folder for the build output. Default dist. Env: `PNYX_OUTPUT`. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--aspect <shape>` | Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config. |
| `--scale <n>` | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |
| `--accept-network <hosts>` | Hosts the deck may load content from: youtube, vimeo or exact origins such as https://example.org, separated by commas (plain http only for this computer). No wildcards. Default: none. Env: PNYX_ACCEPT_NETWORK. Config: network.accept (presets only, a project file may not name origins). |
| `--trust <level>` | Free mode: build at this trust level, strict, extended or custom, without a grant in the deck, and cap a deck that asks for more. Fit, density and word limits become warnings above strict. Refused in an agent session. Env: PNYX_TRUST. Config: trust.default (strict or extended in a project file). |

With `--json`, `data` is `{ deckUrl, presenterUrl, port }`.

```sh
pnyx dev --open
pnyx dev --port 4200 --host localhost
```

### present

Build, serve and show the deck in a window of its own.

Like dev, and then opens the deck in an app window: only the slides, with the native window frame and no tabs or address bar. Chrome, Edge and Brave give that window. Firefox and Safari have no app mode and open a normal window, and pnyx says so in one line. The speaker page opens in the default browser unless --no-speaker. With the default own profile, closing the deck window stops the command on Windows and Linux. On macOS a browser keeps running after its last window closes, so Ctrl+C stops it there. Ctrl+C always closes the window it opened.

```text
pnyx present [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--port <number>` | Port to listen on. Default 4173. Env: `PNYX_PORT`. |
| `--browser <name>` | auto (default: Chrome, Edge, Brave, Firefox, Safari, then the system default), chrome, edge, brave, firefox, safari or default. |
| `--browser-path <file>` | Full path of a browser program, for a browser pnyx does not find. Needs --browser chrome, edge, brave or firefox. |
| `--profile <mode>` | temp (default): a throw-away browser profile, so the window flags always apply and closing the window ends the command. none: join the running browser, where size and position may be ignored. |
| `--fullscreen` | Open the deck window fullscreen. Firefox uses its kiosk mode. |
| `--position <x,y>` | Screen position of the window in pixels, for example 1920,0 for a second screen to the right. Chrome, Edge and Brave only. |
| `--size <w,h>` | Window size in pixels. Default 1280,720. Chrome, Edge and Brave only. |
| `--layout <name>` | Arrangement of the speaker page for this run: notes-first, mark, balanced, stage, notes, preview, next or notes-only. It goes into the speaker page address as ?layout= and is not stored. |
| `--no-speaker` | Do not open the speaker page. Its URL is still printed. |
| `--no-lint` | Skip the browser lint on each rebuild. The deck checks still run. Env: PNYX_LINT=false. Config: lint. |
| `-o`, `--output <dir>` | Folder for the build output. Default dist. Env: `PNYX_OUTPUT`. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--aspect <shape>` | Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config. |
| `--scale <n>` | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |
| `--accept-network <hosts>` | Hosts the deck may load content from: youtube, vimeo or exact origins such as https://example.org, separated by commas (plain http only for this computer). No wildcards. Default: none. Env: PNYX_ACCEPT_NETWORK. Config: network.accept (presets only, a project file may not name origins). |
| `--trust <level>` | Free mode: build at this trust level, strict, extended or custom, without a grant in the deck, and cap a deck that asks for more. Fit, density and word limits become warnings above strict. Refused in an agent session. Env: PNYX_TRUST. Config: trust.default (strict or extended in a project file). |

With `--json`, `data` is `{ deckUrl, presenterUrl, port }`.

```sh
pnyx present
pnyx present --layout notes
pnyx present --fullscreen --position 1920,0
pnyx present --browser firefox --no-speaker
```

### serve

Serve a built deck with presenter sync.

Binds to 127.0.0.1. With --lan it listens on the network and prints a QR code for a phone clicker. The token is part of the URL fragment.

```text
pnyx serve [dir] [options]
```

| Argument | Meaning |
| --- | --- |
| `[dir]` | Built folder. Default dist. |

| Option | Meaning |
| --- | --- |
| `--port <number>` | Port to listen on. Default 4173. Env: `PNYX_PORT`. |
| `--lan` | Listen on the network. Anyone on it can load the deck. Env: `PNYX_LAN`. |
| `--accept-network <hosts>` | Hosts the deck may load content from: youtube, vimeo or exact origins such as https://example.org, separated by commas (plain http only for this computer). No wildcards. Default: none. Env: PNYX_ACCEPT_NETWORK. Config: network.accept (presets only, a project file may not name origins). |
| `--trust <level>` | Free mode: build at this trust level, strict, extended or custom, without a grant in the deck, and cap a deck that asks for more. Fit, density and word limits become warnings above strict. Refused in an agent session. Env: PNYX_TRUST. Config: trust.default (strict or extended in a project file). |

With `--json`, `data` is `{ deckUrl, presenterUrl, clickerUrl, port, lan }`.

```sh
pnyx serve dist --lan
```

### lint

Check the deck and the rendered page.

Runs the deck checks and, when `@pnyx/lint` and Playwright are installed, the browser lint. The page is rendered in memory: lint writes no file, neither the deck nor a build.

```text
pnyx lint [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--aspect <shape>` | Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config. |
| `--scale <n>` | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |
| `--accept-network <hosts>` | Hosts the deck may load content from: youtube, vimeo or exact origins such as https://example.org, separated by commas (plain http only for this computer). No wildcards. Default: none. Env: PNYX_ACCEPT_NETWORK. Config: network.accept (presets only, a project file may not name origins). |
| `--trust <level>` | Free mode: build at this trust level, strict, extended or custom, without a grant in the deck, and cap a deck that asks for more. Fit, density and word limits become warnings above strict. Refused in an agent session. Env: PNYX_TRUST. Config: trust.default (strict or extended in a project file). |

With `--json`, `data` is `{ problems, browserLint }`.

```sh
pnyx lint --json
```

### render

Render a PNG per slide and an optional contact sheet.

```text
pnyx render [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--slide <id>` | Render one slide by id. |
| `--slides <range>` | Render these slide numbers, such as 3, 2-5 or 1,3-5. |
| `--size <WxH>` | Browser window of each image, such as 1280x720. Default the stage size. |
| `--width <px>` | Window width alone; the height follows the deck aspect ratio. |
| `--height <px>` | Window height alone; the width follows the deck aspect ratio. |
| `--contact-sheet` | Also write contact-sheet.png. |
| `--step <n\|last>` | Show this build step on every slide, or the last one. Default: step 0, before any build step. |
| `-o`, `--output <dir>` | Folder for the images, inside the project folder. Default shots. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--aspect <shape>` | Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config. |
| `--scale <n>` | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |

With `--json`, `data` is `{ files: [{ path, bytes }], contactSheet }`.

```sh
pnyx render --contact-sheet
pnyx render --slides 1,3-5 --size 1280x720
```

### export pdf

Export the deck as a PDF.

Uses the browser print path with the page size from the stylesheet. Steps, outline and notes need @cantoo/pdf-lib.

```text
pnyx export pdf [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `-o`, `--output <file>` | PDF file. Default dist/deck.pdf. |
| `--with-steps` | One page per build step. |
| `--range <slides>` | Slides to export, such as 2-5 or 1,4. |
| `--notes` | Speaker notes as annotations. |
| `--outline` | PDF outline from the slide titles. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--aspect <shape>` | Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config. |
| `--scale <n>` | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config. |
| `--size <w,h>` | Window size the export renders at, such as 3440,1440. Default 2560,1440. A fixed frame keeps its own size. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |

With `--json`, `data` is `{ file, pageCount, bytes }`.

```sh
pnyx export pdf --with-steps --outline
```

### export png

Export one PNG per slide.

```text
pnyx export png [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `-o`, `--output <dir>` | Folder for the images. Default dist/png. |
| `--slide <id>` | Export one slide by id. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--aspect <shape>` | Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config. |
| `--scale <n>` | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config. |
| `--size <w,h>` | Window size the export renders at, such as 3440,1440. Default 2560,1440. A fixed frame keeps its own size. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |

With `--json`, `data` is `{ files: [{ path, bytes }] }`.

```sh
pnyx export png -o slides
```

### export notes

Export the speaker notes as markdown.

```text
pnyx export notes [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `-o`, `--output <file>` | File. Default dist/notes.md. |

With `--json`, `data` is `{ file, slideCount, wordCount }`.

```sh
pnyx export notes
```

### export script

Export a speaker script with slide titles and timings.

```text
pnyx export script [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `-o`, `--output <file>` | File. Default dist/script.md. |

With `--json`, `data` is `{ file, slideCount, wordCount }`.

```sh
pnyx export script
```

### template list

List project, user and built-in templates.

Project templates live in ./templates, user templates in ~/.config/pnyx/templates.

```text
pnyx template list
```

With `--json`, `data` is `{ templates: [{ name, title, description, origin, variables }] }`.

```sh
pnyx template list --json
```

### template show

Show a template and its variables.

```text
pnyx template show <name>
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Template name. |

With `--json`, `data` is `{ name, title, origin, variables, files: [{ path, bytes }] }`.

```sh
pnyx template show talk
```

### template save

Save a deck as a template.

Copies the deck, its theme file and the files it uses. Add {{key}} placeholders to the saved deck.md for each variable.

```text
pnyx template save <name> [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Template name. |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--user` | Save to ~/.config/pnyx/templates instead of ./templates. |
| `--title <text>` | Title shown in the template list. |
| `--description <text>` | One-line description. |
| `--variable <key=Label>` | Declare a variable. Repeat for several. |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ dir, files: [{ path, bytes }] }`.

```sh
pnyx template save pitch --variable title="Deck title"
```

### template apply

Create a deck from a template.

```text
pnyx template apply <name> [dir] [options]
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Template name. |
| `[dir]` | Target folder. Default the current folder. |

| Option | Meaning |
| --- | --- |
| `--set <key=value>` | Set a variable. Repeat for several. |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ files: [{ path, bytes }] }`.

```sh
pnyx template apply pitch new-deck --set title="Q1 review"
```

### theme list

List built-in themes and theme files in the project.

```text
pnyx theme list
```

With `--json`, `data` is `{ themes: [{ name, source, mode, label }] }`.

```sh
pnyx theme list
```

### theme show

Show a theme with its contrast check.

```text
pnyx theme show <name>
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Built-in theme, or a theme file or folder: the path, <name>.pnyx or <name>/theme.pnyx. |

With `--json`, `data` is `{ name, theme, contrast }`.

```sh
pnyx theme show warm-editorial
```

### theme apply

Restyle a deck with another theme.

Changes only the theme line in the frontmatter. Slides and notes stay as they are.

```text
pnyx theme apply <name> [deck]
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Built-in theme, or a theme file or folder: the path, <name>.pnyx or <name>/theme.pnyx. |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

With `--json`, `data` is `{ file, theme, previous }`.

```sh
pnyx theme apply clean-light
```

### theme new

Create a theme file from a built-in theme.

```text
pnyx theme new <name> [options]
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Name of the new theme. |

| Option | Meaning |
| --- | --- |
| `--from <theme>` | Built-in theme to copy. Default clean-light. |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ file }`.

```sh
pnyx theme new brand --from clean-light
```

### theme import

Create a theme file from an existing HTML deck or page.

Reads the page statically: its style elements, linked local stylesheets, custom properties, fonts, radius, gradients and a logo or picture. Scripts, event handlers, remote addresses and imports are counted and never used. The result is a theme pack that maps what fits and a report of what was taken, approximated and not mapped.

```text
pnyx theme import <file> [options]
```

| Argument | Meaning |
| --- | --- |
| `<file>` | The .html file to read. |

| Option | Meaning |
| --- | --- |
| `--out <dir>` | Folder of the new theme pack. Default themes/<name>. |
| `--name <slug>` | Name of the theme. Default: the file name. |
| `--dry-run` | Print the report without writing any file. |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ name, dir, file, dryRun, mode, theme, files: [{ path, bytes }], report: { items: [{ status, field, note }], ignored, counts } }`.

```sh
pnyx theme import reference/index.html --name house --dry-run
```

### apply

Apply a batch of operations to a deck.

The batch is a JSON file with an operations list. It is applied completely or not at all, and the deck is written in canonical form. An operation that raises the trust level needs --confirm-trust, which you give only after the person who owns the deck agreed.

```text
pnyx apply <batch> [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `<batch>` | JSON file with the operations. |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--dry-run` | Show the changes and write nothing. |
| `--confirm-trust` | Allow a batch that raises the trust level. |

With `--json`, `data` is `{ file, applied, diff: [{ kind, message }] }`.

```sh
pnyx apply changes.json --dry-run
pnyx apply changes.json --confirm-trust
```

### layout list

List the layouts of the built-in slide types and of the project.

```text
pnyx layout list
```

With `--json`, `data` is `{ layouts: [{ type, source, fields }] }`.

```sh
pnyx layout list --json
```

### layout show

Print the fields of one slide type and a valid deck.md block to copy.

Read this for each slide type you use instead of the whole layout reference. A trailing ? marks an optional field. An unknown type names the nearest one.

```text
pnyx layout show <type>
```

| Argument | Meaning |
| --- | --- |
| `<type>` | Slide type, such as table or cards. |

With `--json`, `data` is `{ type, fields: [{ name, required, shape }], block }`.

```sh
pnyx layout show table
```

### layout new

Create a layout folder with layout.pnyx, layout.html and layout.css.

```text
pnyx layout new <name> [options]
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Layout name. |

| Option | Meaning |
| --- | --- |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ files: [{ path, bytes }] }`.

```sh
pnyx layout new big-number
```

### component new

Create a component script. It needs the custom trust level.

```text
pnyx component new <name> [options]
```

| Argument | Meaning |
| --- | --- |
| `<name>` | Component name. |

| Option | Meaning |
| --- | --- |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ files: [{ path, bytes }] }`.

```sh
pnyx component new counter
```

### icons add

Add an SVG icon to the project.

The SVG must have a viewBox and no scripts, styles or external references.

```text
pnyx icons add <file> [options]
```

| Argument | Meaning |
| --- | --- |
| `<file>` | SVG file inside the project. |

| Option | Meaning |
| --- | --- |
| `--name <name>` | Icon name. Default the file name. |
| `--force` | Replace existing files. |

With `--json`, `data` is `{ file, name, replacesBuiltin }`.

```sh
pnyx icons add logo.svg --name logo
```

### schema

Print a JSON Schema for editor autocomplete.

```text
pnyx schema <name>
```

| Argument | Meaning |
| --- | --- |
| `<name>` | One of config, deck, frontmatter, slide, theme, template, layout, marks, session, batch, settings, presenter-layout. |

With `--json`, `data` is `{ name, schema }`.

```sh
pnyx schema config > pnyx.config.schema.json
```

### doctor

Check Node, the browser, optional packages, the project files, the licence and the install.

Prints the warnings and failures and a count of the checks that passed, or every check with --all. --json always lists every check. Every check has a stable id, see docs/reference/doctor-checks.md. The exit code is 1 when a check fails. Warnings and information do not change it. The check for a newer version asks the registry once, only with --update-check.

```text
pnyx doctor [options]
```

| Option | Meaning |
| --- | --- |
| `--update-check` | Also ask the npm registry once for a newer version. |
| `--timing` | Show how long each check took. |
| `--all` | List every check. By default only warnings and failures are listed. |

With `--json`, `data` is `{ checks: [{ id, status, detail, fix?, ms? }], healthy }`.

```sh
pnyx doctor --json
pnyx doctor --update-check
```

### mcp

Start the MCP server from `@pnyx/mcp`.

Runs over stdio. Prints how to install the package when it is missing.

```text
pnyx mcp
```

With `--json`, `data` is `{ started }`.

```sh
pnyx mcp
```

### update

Say whether a newer pnyx exists and how to get it. Never changes anything.

Asks the npm registry once for the newest version. It detects how pnyx was installed (npx, local, global, plugin, bundle) and prints the exact command. It does not replace itself. --check prints one line and exits 0 whether or not a newer version exists (use --json and data.newer in scripts); a registry that cannot be reached exits 1. Refused in an agent session unless --check.

```text
pnyx update [options]
```

| Option | Meaning |
| --- | --- |
| `--check` | Print one line and exit 0. Allowed in an agent session. |
| `--changelog` | Also fetch the changelog and show what changed, with security entries marked. |

With `--json`, `data` is `{ installed, latest, newer, tags, install: { method, manager }, commands, changelog }`.

```sh
pnyx update --check
pnyx update --changelog
```

### migrate

Upgrade files with an older format version.

Every command reads older formats in memory, so this is optional. With --write it shows a diff, keeps a backup <file>.bak-<UTC> next to each file, replaces the file atomically and asks first. A file with a newer format is refused. --check exits 3 when something needs upgrading. Refused in an agent session with --write.

```text
pnyx migrate [path] [options]
```

| Argument | Meaning |
| --- | --- |
| `[path]` | A file or a folder to look at. Default: every file with a format version in the project. |

| Option | Meaning |
| --- | --- |
| `--check` | Report and exit 1 when something needs upgrading. |
| `--dry-run` | Show the diff and write nothing. |
| `--write` | Write the upgrade after a confirmation. |
| `-y`, `--yes` | Confirm in advance, for a run without a terminal. |

With `--json`, `data` is `{ mode, checkedCount, items: [{ file, format, from, to, diff, backup? }], written }`.

```sh
pnyx migrate --check
pnyx migrate --dry-run
pnyx migrate --write
```

### mcp config

Print the config of an MCP client for the pnyx server.

Prints by default and writes nothing. With --output <path> it saves the snippet to a new file after you confirmed the path on the terminal. It never overwrites, never creates folders and refuses settings and hook files of agents. --remove prints the steps that take the server out again.

```text
pnyx mcp config <client> [options]
```

| Argument | Meaning |
| --- | --- |
| `<client>` | Client id, for example claude-code, cursor, vscode, codex. Use generic (or any) for every other MCP client. |

| Option | Meaning |
| --- | --- |
| `--pin <version>` | Pin the package to a version. |
| `-o`, `--output <file>` | Save the first snippet to this new file. |
| `--remove` | Print the steps that remove the server. |
| `-y`, `--yes` | Confirm in advance, for a run without a terminal. |

With `--json`, `data` is `{ client, label, snippets: [{ label, kind, where, text }], caveat, file?, removal? }`.

```sh
pnyx mcp config claude-code --pin 0.1.0
pnyx mcp config cursor --output .cursor/mcp.json
pnyx mcp config generic
```

### completion

Print a shell completion script.

Generated from the command table. Prints only, for example: pnyx completion zsh > ~/.zfunc/_pnyx. Without a shell it uses the one in $SHELL. The scripts complete command names, options, theme names and the slide ids of the deck in the folder.

```text
pnyx completion [shell] [options]
```

| Argument | Meaning |
| --- | --- |
| `[shell]` | bash, zsh or fish. Default: the shell in $SHELL. |

| Option | Meaning |
| --- | --- |
| `--list <slides\|themes>` | Print the values for completion, one per line, instead of a script. |

With `--json`, `data` is `{ shell, script } or { list, values }`.

```sh
pnyx completion bash
pnyx completion fish > ~/.config/fish/completions/pnyx.fish
```

### export handout

Export a printable handout PDF with slide thumbnails and notes.

Slide thumbnails come from screenshots, the notes from the speaker notes of the deck. Needs Playwright and @cantoo/pdf-lib, except for the layout notes-only, which needs only the PDF library. Text outside Latin (Cyrillic, for one) also needs @cantoo/fontkit.

```text
pnyx export handout [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--layout <name>` | slides-notes (thumbnail and notes, default), notes-only (text only) or grid (thumbnails with lines for your own notes). |
| `--per-page <number>` | Slides per page: 2, 3, 4 or 6. Default 3 for slides-notes and 6 for grid. |
| `--paper <size>` | a4 (default) or letter. |
| `--date <text>` | Print a date in the header: today, or any text such as 2026-12-02. |
| `-o`, `--output <file>` | PDF file. Default dist/handout.pdf. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |

With `--json`, `data` is `{ file, pageCount, slideCount, layout, bytes }`.

```sh
pnyx export handout
pnyx export handout --layout grid --per-page 6 --date today
```

### export pptx

Export a PowerPoint file made of slide images with the notes attached.

One full-slide image per slide, the speaker notes in the notes field and the slide titles as slide names. The slides are pictures and cannot be edited. For venues that insist on PowerPoint. Needs Playwright, nothing else.

```text
pnyx export pptx [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `-o`, `--output <file>` | PPTX file. Default dist/deck.pptx. |
| `--quality <1-100>` | Use JPEG at this quality instead of lossless PNG. Smaller files. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |

With `--json`, `data` is `{ file, slideCount, format, bytes }`.

```sh
pnyx export pptx
pnyx export pptx --quality 85 -o venue.pptx
```

### export bundle

Export a zip of the built deck that opens from a folder.

index.html, notes.html and the files they use, as they are in the build folder. Unzip it and open index.html: no server and no browser tool is needed. Unlike `build --single-file`, the files stay apart.

```text
pnyx export bundle [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `-o`, `--output <file>` | Zip file. Default dist/deck.zip. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |
| `--no-watermark` | Leave the pnyx mark out. Env: PNYX_WATERMARK=false. Config: watermark. |

With `--json`, `data` is `{ file, files: [{ path, bytes }], bytes }`.

```sh
pnyx export bundle -o share.zip
```

### diff

Compare two decks slide by slide.

Compares by slide id and reports added, removed, moved and changed slides with the changed fields and notes, plus theme and meta changes. Each side is a deck.md file or a git revision such as HEAD:deck.md. With --visual it renders the changed slides before and after into one PNG (needs Playwright). Exit code 0 either way.

```text
pnyx diff <a> <b> [options]
```

| Argument | Meaning |
| --- | --- |
| `<a>` | The older deck: a file or a git ref such as HEAD:deck.md. |
| `<b>` | The newer deck: a file or a git ref. |

| Option | Meaning |
| --- | --- |
| `--visual` | Render the changed slides side by side into a PNG. |
| `-o`, `--output <file>` | PNG file for --visual. Default dist/diff.png. |
| `--theme <name\|file>` | Built-in theme name or theme file path. Overrides the deck. Env: `PNYX_THEME`. |

With `--json`, `data` is `{ a, b, meta, added, removed, moved, changed, visual }`.

```sh
pnyx diff HEAD:deck.md deck.md
pnyx diff old/deck.md deck.md --visual --json
```

### recipes

List small ready slides or print one to copy into deck.md.

Without a name it lists the recipes: a cycle, a branch with packets, a layered flow, a pipeline, a compare slider, a checklist, a typing terminal, counters and a glow background. With a name it prints the slide block, ready to paste and adapt. Every recipe builds without a geometry warning.

```text
pnyx recipes [name]
```

| Argument | Meaning |
| --- | --- |
| `[name]` | The recipe to print. |

With `--json`, `data` is `{ recipes: [{ name, type, summary, source }] }`.

```sh
pnyx recipes
pnyx recipes branch >> deck.md
```

### scene check

Check the geometry of the scenes of a deck, without a browser.

Reads the deck with the schema, then lays out every scene and reports nodes outside the canvas, nodes on top of each other, edges that pass through a node, labels wider than their node and too much motion at once. The findings are warnings and the exit code is 0, so it fits into a quick loop: change the scene, check, render.

```text
pnyx scene check [deck] [options]
```

| Argument | Meaning |
| --- | --- |
| `[deck]` | A deck.md file or a folder with deck.md. Default deck.md. |

| Option | Meaning |
| --- | --- |
| `--slide <id>` | Check one slide by id. |

With `--json`, `data` is `{ scenes: [{ id, slide, findings }] }`.

```sh
pnyx scene check --json
pnyx scene check --slide one-round
```

## Options for every command

| Option | Meaning |
| --- | --- |
| `--json` | Print one compact JSON document on stdout. Env: `PNYX_JSON`. |
| `--pretty` | Indent the JSON of --json. |
| `-q`, `--quiet` | No progress lines on stderr. |
| `--verbose` | Print stack traces of unexpected errors and the run time. Env: `PNYX_VERBOSE`. |
| `--color` | Force colour. Turn off with --no-color, NO_COLOR or TERM=dumb. |
| `--no-input` | Never ask a question. A command that needs an answer fails with a hint. Env: `PNYX_INPUT=false`. |
| `--no-banner` | Do not print the logo. Env: `PNYX_BANNER=false`. |
| `--no-animation` | No spinners, no banner reveal, no lines that update in place. Env: `PNYX_ANIMATION=false`. |
| `--ascii` | Draw with ASCII characters only, for terminals without Unicode. Env: `PNYX_ASCII=true`. |
| `--cwd <dir>` | Run as if started in this folder. |
| `--config <file>` | Config file. Default: found by walking up from the folder. |
| `-h`, `--help` | Show help. |
| `-v`, `--version` | Show the version. |

## Config file

`pnyx.config.yaml` is found by walking up from the working folder. Unknown keys are errors. A flag beats an environment variable, which beats the file, which beats the default. The JSON Schema is `pnyx.config.schema.json` in the package, or `pnyx schema config`.

| Key | Type | Meaning |
| --- | --- | --- |
| `version` | integer | Format version of this file. Default: the current one. |
| `deck` | string | Path of the deck file, relative to the config file. |
| `output` | string | Folder for the build output. |
| `theme` | string | Built-in theme name or a theme file path. Overrides the deck. |
| `aspect` | string | Stage shape. Default fill: the slides fill the browser window. 16:9, 16:10 and 4:3 are for older projectors and fixed-format exports. Overrides the deck. |
| `typeScale` | number | Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Raise it to 1.3 for a large room. Overrides the deck. |
| `singleFile` | boolean | Build one self-contained page. |
| `author` | string | Author name for the metadata of exported PDF and PowerPoint files. |
| `keywords` | array | Keywords for the metadata of exported PDF files. |
| `templatesDir` | string | Folder of project templates. |
| `watermark` | boolean | Draw the pnyx mark on every slide. Default true. |
| `lint` | boolean | Run the lint on build and dev. Default true. False is the same as --no-lint. |
| `network.accept` | array | Hosts a deck may load content from: youtube, vimeo or exact origins such as https://example.org. A project config file may name the presets only. No wildcards. Default: none. |
| `trust.default` | string | Free mode: the trust level every deck builds at without its own grant, and the highest one a deck may ask for. A project config file may set strict or extended only. Default: none, each deck uses its own trust field. |
| `serve.port` | integer | Port of dev and serve. |
| `serve.lan` | boolean | Listen on the network. Needs care. |
| `export.withSteps` | boolean | One PDF page per build step. |
| `export.notes` | boolean | Speaker notes as PDF annotations. |
| `export.outline` | boolean | PDF outline from the slide titles. |

## Environment variables

| Variable | Sets | Meaning |
| --- | --- | --- |
| `PNYX_DECK` | `deck` | Deck file path. |
| `PNYX_OUTPUT` | `output` | Build output folder. |
| `PNYX_THEME` | `theme` | Theme name or file. |
| `PNYX_SINGLE_FILE` | `singleFile` | One-page build. |
| `PNYX_LINT` | `lint` | Run the lint. Set false to skip it. |
| `PNYX_PORT` | `serve.port` | Port of dev and serve. |
| `PNYX_WATERMARK` | `watermark` | Draw the pnyx mark. Set false to leave it out. |
| `PNYX_ACCEPT_NETWORK` | `network.accept` | Hosts a deck may load content from, separated by commas. |
| `PNYX_TRUST` | `trust.default` | Free mode: the trust level decks build at, and the most a deck may ask for. |
| `PNYX_LAN` | `serve.lan` | Listen on the network. |

## Error codes of the CLI

### CLI errors

Usage, config, missing tools and command failures.

| Code | Exit | Message | Fix |
| --- | --- | --- | --- |
| `E_CLI_DEP_PLAYWRIGHT` | 4 | This command needs Playwright, which is not installed. | Run `npm install playwright-core` and `npx playwright install chromium`. |
| `E_CLI_DEP_BROWSER` | 4 | Playwright could not start Chromium: {detail} | Run `npx playwright install chromium`. |
| `E_CLI_DEP_PDFLIB` | 4 | PDF outline, notes and --with-steps need @cantoo/pdf-lib, which is not installed. | Run `npm install @cantoo/pdf-lib` or leave out those options. |
| `E_CLI_DEP_LINT` | 4 | The browser lint needs the package `@pnyx/lint`, which is not installed. | Run `npm install @pnyx/lint playwright-core`. |
| `E_CLI_DEP_MCP` | 4 | The MCP server is not installed. | Run `npm install @pnyx/mcp`, then `pnyx mcp` again. |
| `E_CLI_LINT_FAILED` | 3 | The lint found {count} errors, so the build stopped. | Fix the errors listed above or pass --no-lint to build anyway. |
| `E_CLI_BUILD_ASSET_MISSING` | 3 | The file "{path}" is referenced but missing. | Put the file at that path inside the deck folder. |
| `E_CLI_TEMPLATE_NOT_FOUND` | 2 | There is no template named "{name}". | Run `pnyx template list` to see the templates. |
| `E_CLI_TEMPLATE_INVALID` | 3 | The template "{name}" is not valid: {detail} | Fix template.pnyx, see docs/reference/format.md. |
| `E_CLI_THEME_NOT_FOUND` | 2 | There is no theme "{name}". | Run `pnyx theme list` to see the themes. |
| `E_CLI_NAME_INVALID` | 2 | The name "{name}" is not valid. | Use lowercase letters, digits and hyphens, starting with a letter, 48 characters at most. |
| `E_CLI_RANGE_INVALID` | 2 | The range "{value}" is not valid. | Use slide numbers such as 3, 2-5 or 1,4-6. |
| `E_CLI_RECIPE_NOT_FOUND` | 2 | There is no recipe named "{name}". | Use one of: {known}. Run `pnyx recipes` to list them. |
| `E_CLI_SIZE_INVALID` | 2 | The size "{value}" is not valid. | Use --size WIDTHxHEIGHT such as 1280x720, or --width and --height alone, each from {min} to {max} pixels. |
| `E_CLI_SLIDE_NOT_FOUND` | 2 | There is no slide with the id "{id}". | Run `pnyx validate --json` to list the slide ids. |
| `E_CLI_SERVE_PORT_IN_USE` | 1 | The port {port} is already in use. | Pass --port with another number. |
| `E_CLI_SERVE_NO_BUILD` | 1 | There is nothing to serve in "{path}". | Run `pnyx build` first. |
| `E_CLI_SERVE_NET_NOT_ACCEPTED` | 1 | The build in "{path}" needs --accept-network {presets} to serve ({hosts}). | Run again with --accept-network {presets}, or build the deck again without the hosts. |
| `E_CLI_NET_OWN_ORIGIN` | 1 | The accepted host "{host}" is the address of this server on port {port}. | A deck must not frame the server that shows it. Accept the origin of your own app on another port. |
| `E_CLI_EXPORT_FAILED` | 1 | The export failed: {detail} | Run `pnyx doctor` to check the browser setup. |
| `E_CLI_ICON_INVALID` | 3 | The icon file "{path}" is not a safe SVG: {detail} | Use a plain SVG with a viewBox, no scripts and no external references. |
| `E_CLI_BATCH_INVALID` | 3 | The batch file "{path}" is not valid JSON: {detail} | Write a JSON object like {"operations": [...]}, see docs/reference/format.md. |
| `E_CLI_EDIT_BODY` | 1 | The edit request is not valid: {detail} | Send slideId, field (notes, text or new-slide), baseHash and patch, see docs/reference/runtime-contract.md. |
| `E_CLI_EDIT_NOT_FOUND` | 1 | The text to replace was not found exactly once in slide "{slide}". | Reload the presenter page and edit the text again. |
| `E_CLI_AGENT_SESSION` | 5 | "pnyx {command}" changes files outside the deck and is not run from an agent session ({client}). | Ask the person to run the command in their own terminal. |
| `E_CLI_NEEDS_TERMINAL` | 2 | "pnyx {command}" asks for a confirmation and there is no terminal. | Run it in a terminal, or add --yes to confirm in advance. |
| `E_CLI_NOT_CONFIRMED` | 1 | Nothing was changed: the answer was no. | Run the command again and confirm to continue. |
| `E_CLI_FORMAT_NEWER` | 3 | {file} has {format} format version {found}, this pnyx reads up to {supported}. | Update pnyx, or restore an older copy of the file. `pnyx doctor` lists every file. |
| `E_CLI_MIGRATE_NEEDED` | 3 | {count} file(s) use an older format. | Run `pnyx migrate --dry-run` to see the changes, then `pnyx migrate --write`. |
| `E_CLI_MIGRATE_FAILED` | 3 | {file} could not be upgraded: {detail} | Fix the file by hand. Nothing was written. |
| `E_CLI_UPDATE_FAILED` | 1 | The registry could not be asked: {detail} | Check the network. Nothing else was changed. You can read the releases page instead. |
| `E_CLI_MCP_CONFIG_UNKNOWN_CLIENT` | 2 | There is no MCP client "{client}". | Use one of: {known}. |
| `E_CLI_MCP_CONFIG_PATH` | 5 | "{path}" cannot be written: {detail} | Use a path to a config file that does not hold the pnyx server yet, and never a Claude settings or hook file. |
| `E_CLI_EXTENSION_UNSUPPORTED` | 3 | {detail} | Update pnyx or use a supported option. |
| `E_CLI_USAGE_BAD_VALUE` | 2 | The value "{value}" is not valid for {option}. | {expected} |
| `E_CLI_DEP_FONTKIT` | 4 | The handout has text that the standard PDF fonts cannot show, and the font library @cantoo/fontkit is not installed. | Run `npm install @cantoo/fontkit`, or use the layout `grid`, which has no text. |
| `E_CLI_HANDOUT_TRUNCATED` | 1 | The notes of {count} slide(s) were cut to fit their place on the handout. | Use `--layout notes-only` for the full text, or a smaller `--per-page`. |
| `E_CLI_DIFF_READ` | 1 | Could not read "{what}" for the diff: {detail} | Pass a deck.md path inside the project or a git ref such as HEAD:deck.md. |
| `E_CLI_DIFF_NO_GIT` | 1 | The ref "{what}" needs git, which could not be run: {detail} | Install git, or compare two files instead of a ref. |
| `E_CLI_OPEN_FAILED` | 1 | Could not open the browser: {detail} | Open the speaker page by hand: {url} |
| `E_CLI_PRESENT_NO_BROWSER` | 4 | {browser} was not found on this computer. | Install it, point to it with --browser-path <file>, or use --browser auto. |
| `E_CLI_PRESENT_BROWSER_PATH` | 2 | --browser-path "{path}" cannot be used: {detail} | Pass the full path of an installed browser together with --browser chrome, edge, brave or firefox. |
| `E_CLI_BUNDLE_EMPTY` | 1 | The build produced no files to put in the bundle. | Run `pnyx validate` to see why the deck did not build. |
| `E_CLI_CONFIG_PARSE` | 2 | The config file {file} is not valid YAML: {detail} | Fix the syntax or delete the file to use the defaults. |
| `E_CLI_CONFIG_INVALID` | 2 | The config file {file} is not valid: {detail} | See docs/reference/cli.md for the config fields, or use the generated JSON Schema. |
| `E_CLI_ENV_INVALID` | 2 | The environment variable {name} has the value "{value}", which is not valid. | {expected} |
| `E_CLI_SHELL_UNKNOWN` | 2 | There is no completion for the shell "{shell}". | Use bash, zsh or fish. |
| `E_CLI_NEW_DEFAULTS` | 1 | Not asked, so defaults are used for: {missing}. | Set them with {flags}, or add --yes to confirm that the defaults are fine. |
| `E_CLI_NEW_REQUEST_FILE` | 1 | The file "{path}" given to --request could not be read: {detail} | Use --request with the text itself, with @path of a file in the project, or with - for stdin. |
| `E_CLI_USAGE_UNKNOWN_COMMAND` | 2 | Unknown command "{name}". | Run `pnyx --help` to list the commands.{did} |
| `E_CLI_USAGE_UNKNOWN_SUBCOMMAND` | 2 | Unknown subcommand "{name}" under "{group}". | Run `pnyx {group} --help` to list them.{did} |
| `E_CLI_USAGE_UNKNOWN_OPTION` | 2 | {detail} | Run `{help}` to list the options.{did} |
| `E_CLI_USAGE_STDOUT_UNSUPPORTED` | 2 | "-" as the output is not supported by "pnyx {command}". | Use a file or folder path. "-" works for the text and PDF exports of one file, without --json. |
| `E_CLI_CWD_NOT_FOUND` | 2 | The folder "{path}" given with --cwd does not exist. | Check the path, or leave out --cwd to use the current folder. |
| `E_CLI_USAGE_MISSING_ARGUMENT` | 2 | The argument <{name}> is required. | Run `pnyx {command} --help` for the usage. |
| `E_CLI_USAGE_EXTRA_ARGUMENT` | 2 | Unexpected argument "{value}". | Run `pnyx {command} --help` for the usage. |

### File errors

File access, always confined to the project folder.

| Code | Exit | Message | Fix |
| --- | --- | --- | --- |
| `E_FS_NOT_FOUND` | 1 | The file or folder "{path}" does not exist. | Check the path. Paths are relative to the project folder. |
| `E_FS_OUTSIDE_ROOT` | 5 | The path "{path}" is outside the project folder, so nothing was read or written. | Use a folder inside the project ({root}), or run pnyx from a parent folder that holds both the deck and this path. |
| `E_FS_SYMLINK_ESCAPE` | 5 | The path "{path}" leads through a link to a place outside the project folder. | Replace the link with a real file inside {root}. |
| `E_FS_EXISTS` | 1 | "{path}" already exists. | Choose another name or pass --force to replace it. |
| `E_FS_NOT_EMPTY` | 1 | The folder "{path}" is not empty. | Choose an empty folder or pass --force. |
| `E_FS_TOO_LARGE` | 1 | The file "{path}" is larger than {max} bytes. | Use a smaller file. |
| `E_FS_IO` | 1 | Could not access "{path}": {detail} | Check the permissions of the folder. |

### Theme import errors

Reasons `pnyx theme import` refuses a page.

| Code | Exit | Message | Fix |
| --- | --- | --- | --- |
| `E_THEME_IMPORT_UNSUPPORTED` | 2 | "{path}" is not an HTML page, so no theme can be read from it. | Pass the .html file of the deck or page. Screenshots and other files are not read, and no page is fetched from the network. |
| `E_THEME_IMPORT_EMPTY` | 3 | Nothing usable was found in "{path}": no colours, no fonts and no background. | Check that the page sets its look in CSS, in a style element or a linked local stylesheet. Scripts are never run. |
| `E_THEME_IMPORT_TOO_LARGE` | 3 | The page "{path}" is larger than {max} bytes. | Import a smaller page, or save the deck without embedded pictures. |
