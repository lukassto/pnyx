# Your first deck

In this tutorial you create a short deck, check it, add a slide, change its look and build files you can present. It takes about ten minutes. You need Node 22.14 or newer (`node --version`). Nothing is installed: every command runs through `npx`.

Every command in this page is run by a test, so what you read is what happens. If you installed the command with `npm install --global @pnyx/cli`, or run pnyx [from a clone](../how-to/install.md#run-from-a-clone), write `pnyx` where the page says `npx @pnyx/cli`.

## Create the project

```sh
npx @pnyx/cli new my-talk --yes --template blank --title "Why decks are text"
cd my-talk
```

In a terminal `new` asks three short questions instead, see [start a deck](../how-to/build-a-deck.md#start-a-deck). `--yes` and the flags answer them in advance, so the command runs the same everywhere. It wrote five things: `deck.md` with a title slide and a closing slide, `pnyx.config.yaml` for settings, `AGENTS.md` with instructions for a coding agent, `.gitignore` and an empty `assets/` folder.

## Check the deck

```sh
npx @pnyx/cli validate
```

You should see `deck.md is valid: 2 slides, 0 warnings.` If a slide breaks a rule, the command lists each problem with the slide number, the field, a code and a fix, and exits with code 3.

## Add a slide

Open `deck.md` and add this slide before the closing slide. Slides are separated by a line with three dashes, a slide is a block between `::: type` and `:::`, and the speaker notes follow under `Notes:`.

<!-- test: append deck.md -->
```markdown
---

::: stat
id: slides-in-text
value: "5"
label: slides, one text file
:::

Notes:
This is the whole deck. You can read it, diff it and review it.
```

Check again. A typo in a field name is an error, so a mistake cannot slip through:

```sh
npx @pnyx/cli validate
```

It now says 3 slides.

## Change the look

```sh
npx @pnyx/cli theme list
npx @pnyx/cli theme apply clean-light
```

`theme apply` changes only the `theme:` line in the frontmatter. Your slides and notes stay as they are.

## Build the files

```sh
npx @pnyx/cli build
```

You should see `Built 7 files into dist.` The folder `dist/` now holds `index.html`, `notes.html` and the assets. Open `dist/index.html` in a browser and press `S` to open the speaker page. If you have the browser lint installed it runs during the build. Without it you see a warning and the build still succeeds, see [Build a deck](../how-to/build-a-deck.md).

## Export the speaker script

```sh
npx @pnyx/cli export script
```

`dist/script.md` holds your notes slide by slide with the planned times.

## Look at the slides

This step needs Playwright and Chromium, see [Export a deck](../how-to/export.md).

<!-- test: needs-browser -->
```sh
npx @pnyx/cli render --contact-sheet
```

`shots/contact-sheet.png` shows every slide on one page. Look at it before you hand the deck over.

## Where to go next

- Keep editing with live reload: `npx @pnyx/cli dev`.
- Use the deck from a script or an agent: add `--json` to any command.
- Every command and option is in the [CLI reference](../reference/cli.md).
