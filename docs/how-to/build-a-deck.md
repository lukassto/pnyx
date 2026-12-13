# Build a deck

Start a deck, then turn `deck.md` into a folder you can open, host or hand over.

## Start a deck

```sh
pnyx new
```

In a terminal this asks three short questions, and every one can be skipped with Enter:

1. The talk title. Left empty, the agent can name the talk.
2. What the talk is about, in your own words, over as many lines as you like. Enter sends it, Ctrl+J adds a line and Ctrl+E opens `$EDITOR`.
3. How it should look: surprise me, one of six themes (the highlighted one shows a three line preview), a saved template, or a few words of your own.

A summary follows, and then `new` creates the folder and writes your words into `deck.md` under `brief`. The folder is the argument, or made from the title. The language is guessed from your text and the agent corrects it. The stage fills the browser window, see [make the deck fill the browser](fill-the-browser.md).

The last lines are a short prompt for any coding agent: open the folder in your agent and say it. `deck.md` and `AGENTS.md` are the saved hand-off, so the agent finds the brief by itself. In a terminal the prompt is also copied to the clipboard when the machine has a clipboard tool (`pbcopy`, `wl-copy`, `xclip`, `xsel` or `clip`). pnyx does not connect an agent for you here: run `pnyx init` once per machine for that, see [use pnyx with an AI agent](use-with-agents.md).

Every answer has a flag, so the same run works in a script, in CI and in an agent session, which never ask a question and never start an agent:

```sh
pnyx new my-talk --title "Q3 review" --request @brief.md --look warm-editorial
```

| Flag | Meaning |
| --- | --- |
| `--title <text>` | The title. |
| `--request <text\|@file\|->` | What the talk is about (stored as `brief.request`): the text, a file of the project, or stdin. |
| `--look <theme\|text>` | A built-in theme, a saved template or a few words. |
| `--agent <name>` | Start this agent in the new folder with the prompt: `claude`, `codex`, `gemini`, `hermes` or `opencode`. Without it no agent is started. |
| `--no-launch` | With `--agent`: do not start the agent, only print the command. |
| `--yes` | Accept the defaults and ask nothing. |
| `--no-input` | Never ask, whatever the terminal. |

Missing answers take their defaults, and the run prints a note that names the flags. The [CLI reference](../reference/cli.md#new) has the rest. The logo shows on the first line of `pnyx new` and animates on the first run on a machine.

## Build the files

```sh
pnyx build
```

This writes `dist/index.html`, `dist/notes.html` and `dist/assets/`, and copies the images the deck uses next to them. Open `dist/index.html` in a browser. The pages work from `file://`.

Choose another folder with `-o`. The folder must be inside the project:

```sh
pnyx build deck.md -o public
```

## Build one file per page

```sh
pnyx build --single-file
```

Each page then holds its styles, scripts, fonts and images, so you can mail it or put it on a share. Two files are written, `index.html` and `notes.html`.

## What stops a build

- **Validation errors.** Fix what `pnyx validate` reports. Every error names the slide, the field and a fix.
- **Missing files.** An image or theme file that the deck refers to must exist. The build writes nothing in that case.
- **Lint errors.** When `@pnyx/lint` and Playwright are installed, the build runs the browser lint on the output and stops on errors. Without them the build prints a warning and skips the gate. `--no-lint` skips it on purpose, so say why when you use it.
- **Sample text.** A slide that still holds a placeholder phrase such as "add your text here" or "explain the first idea in one line" stops the build with `E_LINT_PLACEHOLDER_TEXT`. Replace the text or remove the slide.

When the lint gate stops a build, the output folder is removed, so no half-built `dist/` is left to present.

## Videos and demos from the network

A `video` slide from YouTube or Vimeo and a `demo` slide that embeds a page show a link card until you accept the host: `pnyx build --accept-network youtube`. The flag works on `build`, `dev`, `present`, `serve` and `lint`, see [embed video and live demos](embed-video-and-demos.md#how-do-i-allow-a-host).

## Preview while you edit

```sh
pnyx dev
```

This builds, serves on `http://127.0.0.1:4173` and rebuilds when a file changes. The page reloads after each good build and keeps the slide you were on. A failed build shows a red message on the page and in the terminal and keeps serving the last good build.

## Use your own layouts, icons, CSS and themes

The build reads these files from the deck folder and gives them to the renderer:

| File or folder | What it is | Needs |
| --- | --- | --- |
| `layouts/<name>/` | A slide layout: `layout.pnyx`, `layout.html`, `layout.css`. | `trust: extended` |
| `components/<name>.html` | A reusable piece for layouts and HTML slides. | `trust: extended` |
| `custom.css` | Scoped styles for the whole deck. | `trust: extended` |
| `icons/<name>.svg` | Your own icons. | any level |
| `custom.js`, `scripts/*.js` | Scripts that run in the page. | `trust: custom` |

A file that needs a higher level than the deck has is not used, and the build says so with `E_TRUST_FILE_IGNORED`. Raise the level yourself in the frontmatter. An agent that wants to raise it passes `--confirm-trust` to `pnyx apply` only after you agreed.

A theme file such as `themes/blueprint/theme.pnyx` is read as a theme pack: the `layouts/`, `components/`, `icons/`, `assets/`, `fonts/` and `custom.css` next to it come with it. `pnyx theme apply themes/blueprint` switches a deck to it without touching the slides. `pnyx theme new brand` creates a pack from a built-in theme, `pnyx theme import` creates one from an existing HTML deck ([import a theme](import-a-theme.md)), `pnyx layout new`, `pnyx component new` and `pnyx icons add` create the other files. Layers behind the slides and slide numbers are part of the look, see [restyle a deck](restyle-a-deck.md). `examples/showcase` uses all of them.

When a deck is given on the command line, as in `pnyx build examples/showcase`, the output goes to `dist` beside that deck.

## Settings

Put settings you repeat into `pnyx.config.yaml`. The file is found from any subfolder. A flag beats an environment variable, an environment variable beats the file. Keys and variables are listed in the [CLI reference](../reference/cli.md#config-file).

## Look at the result

```sh
pnyx render --contact-sheet
```

This writes one PNG per slide and a contact sheet to `shots/`. It needs Playwright, see [Export a deck](export.md).
