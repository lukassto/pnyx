# Prompts for agents

Ten prompts to copy into the chat with your agent. Each one says which MCP tool or CLI command the agent uses, so you can see what will happen and check it. Replace the words in capitals. The agent should validate and render after every change, see [using pnyx as an AI coding agent](../agents/README.md).

Ask for one change at a time and look at the result in between. Prompts that change the look or raise what a deck may use should be answered by you, not assumed by the agent.

## Restyle the deck

```text
Restyle my deck in a warm editorial look with a terracotta accent. Keep every word of the content. Show me the contact sheet before and after.
```

Leads to: `deck_apply` with `setTheme`, or `pnyx theme apply warm-editorial`, then `deck_render` or `pnyx render --contact-sheet`.

## Add a new layout

```text
None of the slide types fits three big numbers in a row. Check which layouts exist, use one if it fits, and otherwise create a layout called big-numbers. Ask me before you raise the trust level.
```

Leads to: `deck_catalog` or `pnyx layout list`, then `pnyx layout new big-numbers` and a `custom` slide. Layouts need `trust: extended`, see [write a layout](write-a-layout.md) and [trust levels](trust-levels.md).

## Add animation

```text
Add a subtle fade-up entrance to every slide, and reveal the items of the cards slides one by one.
```

Leads to: the `anim` and `build` look fields through `deck_apply` with `updateSlide`. A flow that lights up step by step is a `steps` slide with `animate`, see [add animations](add-animations.md).

## Add icons

```text
Give every card an icon that matches its text. Use the bundled icons and tell me which names you picked.
```

Leads to: the `cards[].icon` field through `deck_apply`. Your own SVG goes in with `pnyx icons add FILE --name NAME`, see [add icons](add-icons.md).

## Restructure the story

```text
Move the problem before the solution, merge slides 4 and 5 into one, and drop anything that repeats an earlier slide.
```

Leads to: `deck_apply` with `moveSlide`, `updateSlide` and `removeSlide`, then `deck_validate`.

## Shorten for a five-minute slot

```text
Cut this talk to five minutes. Keep the slides that carry the argument, move detail into the speaker notes and set the duration. Tell me what you removed.
```

Leads to: `removeSlide`, `setMeta` for `duration`, then `pnyx validate`, which warns when the slide timings and the duration disagree.

## Translate

```text
Translate the whole deck into German, notes included. Keep the slide ids and the structure, set the language, and then check that no title wraps to more lines than before.
```

Leads to: `updateSlide` and `setNotes` for each slide, `setMeta` for `lang`, then `pnyx lint` and `pnyx render`. Replace German with Russian or any language you speak.

## Add speaker notes

```text
Write speaker notes for every slide without any. Spoken language, short cues instead of a script, about 30 seconds per slide.
```

Leads to: `setNotes`, checked by `pnyx lint`, which warns about slides without notes. Ask for cue lines such as `[do]` or `[ask]` when the speaker also acts, see [edit a deck](edit-a-deck.md#write-speaker-notes-with-cues).

## Arrange the speaker page for a lectern

```text
I will present this from the notes at a lectern. Make the speaker page stage-first with large notes text.
```

Leads to: `setMeta` with `presenter` set to `layout: stage` and `notesSize: 2`, see [deck settings](../reference/format.md#deck-settings-frontmatter). It is a suggestion: a presenter who chose an arrangement of their own keeps it.

## Make a handout

```text
Give me a handout: the speaker notes as a markdown file and a PDF of the slides with the outline and the notes.
```

Leads to: `pnyx export notes` and `pnyx export pdf --outline --notes`. The PDF export needs Playwright, see [export a deck](export.md).

## Check the deck

```text
Validate and lint the deck, render the contact sheet and review it like a first-time audience member. List what is wrong, fix what is clearly a mistake and ask me about the rest.
```

Leads to: `deck_validate`, `deck_render`, or `pnyx validate`, `pnyx lint` and `pnyx render --contact-sheet`.
