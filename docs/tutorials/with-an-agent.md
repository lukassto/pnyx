# Build a deck with an agent

In this tutorial an agent builds a five minute talk from a chat, you review the rendered slides, and you ask for a different look. It takes about fifteen minutes. You need a coding agent with the pnyx MCP server connected and, if the client supports it, the pnyx skill. [Use pnyx with an AI agent](../how-to/use-with-agents.md) has the setup for each client. Rendering slide images and the browser lint need Chromium, see [lint a deck](../how-to/lint-a-deck.md).

The conversation below is illustrative. A real agent words things differently and may ask more or fewer questions. The tool calls are real: a test sends each `json` block on this page to the MCP server in order, so the names, arguments and results are what the server does. The tools are listed in the [MCP tools reference](../reference/mcp-tools.md).

## Connect pnyx to your agent

The quick way is `npx @pnyx/cli init`, run once per machine. It finds the coding agents on your machine, shows the command it would run for each, asks once and runs each agent's own add command, then checks that the pnyx MCP server answers. `npx @pnyx/cli init --dry-run` only prints, and `--skill` installs the skill for every agent it finds (`npx @pnyx/cli skill install --agent <id>` does it for one). To see or do it by hand, print the setup for your client. This example is for Claude Code, and `npx @pnyx/cli mcp config --help` lists the other clients:

```sh
npx @pnyx/cli mcp config claude-code
```

It prints the command to run, for example `claude mcp add --transport stdio pnyx -- npx -y @pnyx/cli mcp`. Run that line in a terminal, restart the client and ask the agent: "List the pnyx tools."

## Ask for the talk

You start with one sentence.

> **You:** Make a five minute talk for my team on why we should write a short design note before we code. Calm tone.
>
> **Agent:** Four questions before I write anything. Who is in the room? Which two or three points must be in it? Do you have facts or numbers I may use? Which language?
>
> **You:** Eight engineers, all know the codebase. Points: a note is cheaper than a rewrite, one page is enough, review the note not the code. No numbers, I do not have any. English.

The skill makes the agent ask first and keep to what you told it. It does not invent numbers.

## Let the agent start the project

The agent creates a folder with `deck_new`. A theme is set at the start, and it will not change it later unless you ask. Without a template the project starts with a title slide and a closing slide only. This agent picks the `talk` template, which has five sample slides to rewrite.

<!-- tool: deck_new -->
```json
{ "dir": "design-notes", "template": "talk", "title": "Write the design note first", "theme": "clean-light" }
```

The server answers with the files it wrote: `deck.md`, `pnyx.config.yaml`, `AGENTS.md`, `.gitignore` and an `assets/` folder. The deck holds five sample slides for the agent to rewrite.

Next the agent asks for the slide types and their limits, so it writes slides that fit:

<!-- tool: deck_catalog -->
```json
{ "sections": ["layouts", "limits"] }
```

And it reads the outline of the deck it made. Slides are addressed by id, never by number, so a later insert cannot move a target.

<!-- tool: deck_get -->
```json
{ "deck": "design-notes" }
```

## Preview the change

The agent plans a talk of six slides: the title, the agenda, one sentence to remember, a comparison, three cards and a closing. It sends the batch with `dryRun` first. Nothing is written, and the result holds a diff that you can read.

<!-- tool: deck_apply -->
```json
{
  "deck": "design-notes",
  "dryRun": true,
  "operations": [
    { "op": "setMeta", "meta": { "duration": 5 } },
    {
      "op": "updateSlide",
      "target": "agenda",
      "patch": { "items": ["The problem", "What a design note is", "How we use it"] }
    },
    {
      "op": "updateSlide",
      "target": "the-point",
      "patch": { "text": "A note is cheaper than a *rewrite*." }
    },
    {
      "op": "setNotes",
      "target": "the-point",
      "notes": "Pause after this sentence. The rest of the talk explains it."
    }
  ]
}
```

A batch applies completely or not at all. If one operation names a slide that does not exist, the file stays as it was.

## Write the slides

Now the real batch. The agent sets the author, fills the cards, adds a comparison after the statement and writes a note for every new slide.

<!-- tool: deck_apply -->
```json
{
  "deck": "design-notes",
  "operations": [
    { "op": "setMeta", "meta": { "duration": 5 } },
    { "op": "updateSlide", "target": "opening", "patch": { "author": "The platform team" } },
    {
      "op": "updateSlide",
      "target": "agenda",
      "patch": { "items": ["The problem", "What a design note is", "How we use it"] }
    },
    {
      "op": "updateSlide",
      "target": "the-point",
      "patch": { "text": "A note is cheaper than a *rewrite*." }
    },
    {
      "op": "setNotes",
      "target": "the-point",
      "notes": "Pause after this sentence. The rest of the talk explains it."
    },
    {
      "op": "addSlide",
      "at": { "after": "the-point" },
      "slide": {
        "type": "compare",
        "id": "two-ways-to-start",
        "title": "Two ways to start",
        "left": {
          "title": "Code first",
          "tone": "bad",
          "items": ["Find the problem in review", "Rewrite the middle", "Lose a week"]
        },
        "right": {
          "title": "Note first",
          "tone": "good",
          "items": ["Find the problem on paper", "Change one paragraph", "Lose an hour"]
        },
        "notes": "Same task, two orders. The point is where the surprise arrives: in review, or on paper."
      }
    },
    {
      "op": "updateSlide",
      "target": "three-ideas",
      "patch": {
        "title": "What goes in the note",
        "cards": [
          {
            "title": "The goal",
            "text": "One sentence on what changes for the user.",
            "tone": "accent"
          },
          { "title": "The plan", "text": "The main steps and what you will not do." },
          {
            "title": "The risks",
            "text": "What could go wrong and how you would notice.",
            "tone": "good"
          }
        ]
      }
    },
    {
      "op": "setNotes",
      "target": "three-ideas",
      "notes": "One page is enough. If the note needs more, the change is probably two changes."
    },
    {
      "op": "updateSlide",
      "target": "thank-you",
      "patch": { "text": "Try it on your next change" }
    }
  ]
}
```

The result lists the slides that changed and any warnings. The agent has six slides in `deck.md`. A slide in the file looks like this:

<!-- test: deck-contains -->
```markdown
::: statement
id: the-point
text: A note is cheaper than a _rewrite_.
:::

Notes:
Pause after this sentence. The rest of the talk explains it.
```

## Validate

<!-- tool: deck_validate -->
```json
{ "deck": "design-notes" }
```

The result says whether the deck is valid and lists errors and warnings with the slide, the field path and a fix. The agent corrects every error before it goes on. Warnings, such as a slide without notes, it fixes or tells you about.

## Review the rendered slides

Valid text can still look wrong, so the agent renders the slides and looks at them. Without slide ids, `deck_render` returns a contact sheet of the whole deck.

<!-- tool: deck_render -->
```json
{ "deck": "design-notes" }
```

The images come back to the agent as images, and the PNG files are written to the project. Open the same files yourself. Look at the contact sheet first and ask three questions:

1. **Is the rhythm good?** No more than two slides of the same kind in a row, and a slide with detail between large statements.
2. **Is anything empty or cramped?** A slide with one short line in a large space, or a card that is much taller than the others.
3. **Is the text cut?** The browser lint also checks this, see [lint rules](../reference/lint-rules.md), but your eyes are the final check.

Then ask for single slides at full size by id. At most eight per call:

<!-- tool: deck_render -->
```json
{ "deck": "design-notes", "slides": ["two-ways-to-start", "three-ideas"] }
```

Suppose the comparison reads fine but the statement slide feels bare. Tell the agent in plain words:

> **You:** The statement slide is too plain. Can it say what the note costs?
>
> **Agent:** I will keep the sentence and use the notes for the cost. A statement works because it is short.

The agent keeps the slide short and moves the cost into the speaker notes, which is the rule of the skill: split or move detail, never shrink.

<!-- tool: deck_apply -->
```json
{
  "deck": "design-notes",
  "operations": [
    {
      "op": "setNotes",
      "target": "the-point",
      "notes": "Pause after this sentence. A note costs about an hour. A rewrite costs a week. The rest of the talk explains how to get the hour."
    }
  ]
}
```

## Change the look

You like the content and want a darker look for a dim room.

> **You:** Can we try the cyan mint theme? The room will be dim.
>
> **Agent:** Yes. The text stays as it is, only the theme changes.

A theme change needs your agreement. The server refuses a batch that changes the theme unless the call sets `allowThemeChange`, and the agent sets it only after you asked.

<!-- tool: deck_apply -->
```json
{
  "deck": "design-notes",
  "allowThemeChange": true,
  "operations": [{ "op": "setTheme", "theme": "cyan-mint" }]
}
```

Without the flag the call fails with `E_MCP_THEME_GUARD`, and the deck stays on `clean-light`. A look change for a single slide, such as a background, is a field of that slide and needs no flag, see [restyle a deck](../how-to/restyle-a-deck.md). The agent renders again to check the new look:

<!-- tool: deck_render -->
```json
{ "deck": "design-notes" }
```

## Build the deck

When the images look right, the agent builds. The browser lint gates the build: it fails on errors unless the call sets `force`, which an agent uses only after telling you why.

<!-- tool: deck_build -->
```json
{ "deck": "design-notes" }
```

The result names the files, `design-notes/dist/index.html` and `design-notes/dist/notes.html` among them. The agent tells you where they are and what it changed. To present, follow [present it](present-it.md).

## What you did

You gave a goal, an audience and the points to cover, and answered the agent's questions. You read a dry run, looked at the contact sheet and asked for one change and one new look. The agent never wrote a style, picked a theme alone or went past a lint error.

## Where to go next

- Ten prompts that work well are in [prompts for agents](../how-to/prompts-for-agents.md).
- To change a deck later, read [edit a deck](../how-to/edit-a-deck.md).
- What an agent may and may not do without asking is on [using pnyx as an AI coding agent](../agents/README.md).
