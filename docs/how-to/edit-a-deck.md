# Edit a deck

A deck is the file `deck.md`, so you can change it in three ways and mix them freely: ask your agent, edit the text yourself, or change the look. Every way ends in the same checks, so a change that breaks a limit is reported with the slide, the field and a fix.

| You want to | Use | Needs |
| --- | --- | --- |
| Describe the change in words | [Ask your agent](#ask-your-agent) | An agent with the pnyx skill, the CLI or the MCP server |
| Fix a word, reorder, add notes | [Edit deck.md by hand](#edit-deckmd-by-hand) | An editor and `pnyx dev` |
| Change colours, fonts or a layout | [Change the look](#change-the-look) | `pnyx theme`, `pnyx layout` or the theme editor |

## Ask your agent

Say what you want in plain language. The agent reads the deck, changes it with one batch of operations (`deck_apply` over MCP, or edits to `deck.md` with the CLI), validates it, renders it and shows you the slides. A batch is applied completely or not at all, so a half-finished edit never reaches the file.

[Prompts for agents](prompts-for-agents.md) holds ten prompts you can copy: restyle, new layout, animation, icons, restructure, shorten for a five-minute slot, translate, speaker notes, handout and a final check. Each one names the tool or command it leads to.

Ask for one change at a time and look at the result before the next one. If a change looks wrong, say what you see ("the title wraps to three lines") and let the agent fix it.

## Edit deck.md by hand

Start the live preview in the project folder:

```sh
pnyx dev
```

It builds the deck, serves it on `http://127.0.0.1:4173` and rebuilds when you save. The page reloads after each good build and keeps the slide you were on. A failed build shows the problem on the page and keeps the last good build, so you can fix it and save again.

A small deck looks like this:

```markdown
---
schemaVersion: 1
title: Quarterly review
duration: 5
theme: clean-light
---

::: title
id: opening
title: Quarterly review
subtitle: What shipped and what is next
:::

Notes:
Open with the one thing people should remember.

---

::: statement
id: headline
text: We shipped on time
:::

Notes:
Pause here.
```

Most edits are small. Changing one sentence on the second slide is a six line diff:

```diff
 ::: statement
 id: headline
 kicker: Result
-text: We shipped on time
+text: We shipped **two weeks early**
 :::
```

Slides are blocks between `:::` lines, notes sit under `Notes:` and a line with `---` starts the next slide. Text allows bold, italic, code and links, nothing else. See the [deck format reference](../reference/format.md) for every field and limit.

Check your work any time:

```sh
pnyx validate
```

The command lists every problem with the slide number, the field path and a fix. Fix them top to bottom, run it again, and look at the result with `pnyx render --contact-sheet`.

## Write speaker notes with cues

Say and do are different jobs, so the notes keep them apart. Write the text you say as usual. Put what you do on a line of its own, right after the sentence it belongs to, and start the line with a cue word in square brackets:

```markdown
Notes:
This is where the numbers come from.
[do] Open the report in the other window.
[ask] What would you expect the total to be?
[pause 5s]
Now the three parts, one by one.
[point 1] Start with the first item.
[point 2] Then the second.
```

The cue words are `[do]`, `[demo]`, `[ask]`, `[point N]`, `[pause]` and `[time 2m]`. `[point N]` names the Nth item of the slide, and `pnyx lint` warns when the slide has fewer. An `html` or `custom` slide has no countable items, so its `[point N]` cues are not checked. Keep cues short and few, up to 12 per slide. The [format reference](../reference/format.md#cues-in-notes) lists every cue and its argument. Your agent can write them too: ask for "notes with cues for what to say, do, ask and point at". Why cues are plain lines is in [how speaker note cues work](../explanation/notes-cues.md).

## Change the look

### Pick or edit a theme

A deck names its theme in the frontmatter. Change the line, or let the CLI do it without touching the slides:

```sh
pnyx theme apply warm-editorial
```

For your own colours and fonts, copy a built-in theme into a file and edit it:

```sh
pnyx theme new brand --from clean-light
```

This writes `themes/brand/theme.pnyx`. Point the deck at it, which changes only the `theme:` line:

```sh
pnyx theme apply themes/brand
```

The theme editor on the themes page of the site shows a change live, checks contrast and exports a valid `theme.pnyx` with its header. Apply it with `pnyx theme apply ./theme.pnyx`.

### Restyle one slide

Any slide can set typed look fields. They hold for the following slides until a later slide sets them again, and the leading underscore form (`_anim`) holds for one slide only. See the look fields in the [format reference](../reference/format.md#look-fields), [add animations](add-animations.md) and [restyle a deck](restyle-a-deck.md).

```markdown
::: statement
id: headline
text: We shipped **two weeks early**
anim: fade-up
style:
  accent: "#A83E1A"
  density: spacious
:::
```

### Add a layout or a theme pack

Built-in slide types are the safe default. When you need a shape they do not have, create a layout folder and use it from a `custom` slide:

```sh
pnyx layout new big-number
```

This writes `layouts/big-number/layout.pnyx`, `layout.html` and `layout.css`. Declare the fields in `layout.pnyx`, then use the layout. Layouts need `trust: extended` in the frontmatter, which an agent raises only after you agree, see [trust levels](trust-levels.md) and [write a layout](write-a-layout.md).

```markdown
---
schemaVersion: 1
title: Layout example
trust: extended
---

::: custom
id: big-number
layout: big-number
data:
  number: "92%"
  label: of readers finish the deck
:::
```

A theme pack is a folder with `theme.pnyx` and optionally `layouts/`, `components/`, `icons/`, `assets/` and `fonts/`. It restyles a deck without touching the text, see the [themes reference](../reference/themes.md). Add your own icon with `pnyx icons add logo.svg --name logo`, see [add icons](add-icons.md).

## Where to go next

- [Prompts for agents](prompts-for-agents.md)
- [CLI reference](../reference/cli.md)
- [Build a deck](build-a-deck.md)
