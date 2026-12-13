# Mark up slides

Marks are numbered notes on a slide: "fix this later", "ask here". Use them while you rehearse, then hand them to an agent or paste them into your notes.

## Drop a mark

1. Press `M` on the speaker page, or pick Marks in the tool bar. A pill in the tool bar, next to the tools and never over the slide, says "Click to drop a pin, drag to draw a box" and "Click a mark, then Delete to remove it", and the button turns magenta. A badge on the button and in the pill says "Visible to the audience" (magenta) or "Private" (grey), so you always know who sees what you draw. The first time you enter marks mode a toast says the same.
2. Move over the slide. A pin follows the pointer. Marks are free, so nothing on the slide is picked or named.
3. Click for a pin or drag for a box. While you drag, the growing box shows on the deck page too, and the audience sees the start of the mark from the first moment. `Esc` during a drag throws the box away on both pages. The finished mark appears with its number and a toast says "Mark 3 added" with Undo.

There is no note to write. The number is what you say aloud and what the list shows.

Press `Esc` to leave mark mode, and the pointer tool takes over again. On a phone, tap the Marks tool and then the slide.

## Find and change marks

The Marks tab lists the marks of this slide or of all slides. Hovering a row lights its pin and the other way round. Click a row to jump to the slide and flash its mark. The check box marks it done.  `X` hides or shows the marks on the preview. `C` clears the drawings of a slide and leaves marks alone.

## Delete a mark

Every way below tells the audience deck at once, so the mark leaves the audience page too, and every one shows a toast with Undo that brings the mark back with the same number.

- Hover a pin or a box on the preview, in marks mode or not: a small round x appears on it. Click it.
- Click a pin or a box to select it (it gets an outline and the x), then press `Delete` or `Backspace`. `Esc` deselects.
- Right-click a mark and pick Delete.
- On a touch screen, tap a mark to select it and tap the x, or press and hold the mark for about half a second.
- In the Marks tab every row has a trash button that is always visible. "Clear all marks on this slide" and "Clear all marks" remove many at once, with one undo.

Numbers stay stable per slide: deleting mark 2 leaves 1 and 3, and the next new mark on that slide takes the free number 2. Clearing a slide's marks starts its numbering at 1 again. Other slides keep their own numbers.

Marks are kept per slide in your browser, so a reload shows them again.

## Private or on the deck

By default the audience page shows marks and drawings too. To keep marks private, turn off "Show marks on the deck" in the settings, and nothing of a mark is mirrored, not even while you draw. To show only finished marks, turn off "Show marks while drawing on the deck". The marker colour, the box outline, the pin size and the box fill are settings too, and the deck uses them. The deck can also let marks fade after a few seconds, or clear them when the slide changes. That hides them from the audience only, your list keeps them. The badge and the first-time toast tell you which of the two is active. The pnyx mark in the corner of every slide is not a mark and cannot be marked.

## Hand them to an agent

The View tab of the Layout window and the command palette have "Export marks". The Marks tab has "Copy as notes", which puts one checkbox line per mark on the clipboard (number and position from 0 to 1), and "Download", which saves `<deck>.marks.pnyx`, see [pnyx files](../reference/pnyx-files.md).

```text
## Slide 4: The chart (#chart)
- [ ] (3) @ 0.30,0.40
```

Under `pnyx dev` the marks are also written to `<deck>.marks.pnyx` next to `deck.md` as you go, and "Send marks to agent" writes it at once. Tell the agent: "Read the marks file and apply the open marks." The file keeps done marks with `done: true`. See the [runtime contract](../reference/runtime-contract.md) for its structure.
