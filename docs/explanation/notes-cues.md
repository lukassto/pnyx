# How speaker note cues work

Speaker notes can separate what to say from what to do. This page explains the choices behind the [cue syntax](../reference/format.md#cues-in-notes).

## Why a line marker in plain text

A speaker needs to tell apart what to say from what to do: switch to a demo, press a key, ask the audience a question, point at an item, stop for a moment. A cue has to sit at the place in the text where it happens, show up at a glance on the speaker page, and survive copy and paste. It must also keep decks without cues exactly as they were, keep `deck.md` round trips exact, and not open a way to inject markup into the notes panel.

So the notes stay one text field. A cue is one line that starts with a lowercase word in square brackets. Nothing in the schema, the JSON operations or the serializer changes, `schemaVersion` stays 1, and the cue is written and read as the line it is. The text is split into spoken text and cues only when notes are rendered or checked.

## How other tools do it

How other tools mark things in notes, read once:

- Slidev writes notes as an HTML comment at the end of a slide and marks clicks in them with `[click]` ([syntax guide](https://sli.dev/guide/syntax), click markers as described in the Slidev documentation). A cue sits in the flow of the text, which is the model used here.
- reveal.js takes notes from `<aside class="notes">`, `data-notes` or a `Note:` line, all one undifferentiated text ([speaker view](https://revealjs.com/speaker-view/)).
- Marp and Marpit take notes from HTML comments and have no cue vocabulary ([Marpit](https://marpit.marp.app/)).
- Teleprompter and script conventions put directions in square brackets or parentheses on their own line, often in capitals, such as `[PAUSE]` or `(slide)`. Presenter coaching tools show pauses and timing hints inline.

Common ground: a bracketed marker at the point of the text, in plain text that survives copy and paste. None of them has a closed vocabulary or a colour per kind.

## Choices

- The vocabulary is closed: `do`, `demo`, `ask`, `point`, `pause`, `time`. A line with another word, a bad argument or the form of a link stays plain text, and the lint warns about it. A closed set makes the colours and labels fixed and keeps agents from inventing markers.
- The kind comes from the closed list and the argument from a strict pattern, so both are safe as a class name and as text, and both are escaped anyway. The text of a cue goes through the same inline renderer as the notes.
- The label word is written by the speaker page in the language of its interface, so the build holds no visible text of it. Each kind has a colour token (`--pnx-chrome-cue-*`) with values for the fallback, light and dark schemes. The cue colours belong to the presenter page and do not follow the deck theme.
- Cues are actions, not spoken text, so the notes length and pace rules and the MCP outline count only the other lines.
- Writing cues needs no operation of its own: `setNotes`, `updateSlide`, the CLI and the MCP tools take the text as it is.

## What cues do not do

- A click on `[point N]` does not highlight the item on the deck page. An item has no stable address on the stage, so the cue is a label.
- The speaker page does not mark the current cue while a timer runs, and `[time]` does not drive the pacing.
- A bracket word in the middle of a line is not a cue. A line is the unit, which keeps parsing, escaping and editing simple for agents and people.
