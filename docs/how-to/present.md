# Present with the speaker page

Use the speaker page to see the notes, the next slide and your timing while the audience sees only the deck.

## Pick a view

The top bar of both pages has a switcher with three views:

- Deck: the audience page. It shows the slide only, and the controls wait in a corner (see below).
- Presenter: for two screens. The speaker page with the current slide and the tools on the left, the next slide and your notes at full height on the right.
- Split: for one screen. A big current slide with the notes underneath it, and the next slide and the slide list on the right. Use it on a laptop without a second monitor, or to rehearse.

Press `V` to cycle through them. The address holds the view: `?mode=deck`, `?mode=presenter` or `?mode=split`, and `?view=notes`, `marks` or `slides` for the tab. Open a link to `notes.html?mode=deck` and you land on the deck with the same slide and step, so a link can point at any view. The menu (the three dots) has "Copy link to this view", "Open deck on second screen" and "Print handout". `?hide=ui` hides the bars for a recording.

## Show the controls on the deck page

The deck page is clean by default: no view switch, no slide counter, no buttons, so a projector, a shared window or the window of `pnyx present` shows the slide and nothing else. The controls live in the bottom corner opposite the pnyx mark (bottom left with the default mark). Move the mouse into that corner and three quiet dots appear. Hover them and the controls open. They hide again about 2.5 seconds after the pointer leaves. On a touch screen, tap the corner to open them and tap it again to close. With the keyboard, Tab shows them and moving focus away hides them. Every shortcut works while they are hidden, see the [keyboard reference](../reference/keyboard.md). The help (`?`) mentions the corner.

The setting "Deck controls" (under More in the presenter settings) changes this: "Corner only" is the default, "After 2 s", "After 3 s" and "After 5 s" show the controls on any movement and hide them after that rest, and "Always shown" keeps them visible. The progress bar and the watermark are not affected. Print and PDF export never contain the controls.

## Open both pages

For a deck window without tabs or an address bar, run `npx @pnyx/cli present`, see [present in a window of its own](present-in-a-window.md). The steps below open the built files by hand.

1. Open `index.html` in a browser window and put it on the projector or shared screen.
2. Press `S` on the deck page, or use the speaker button in the corner. A second window opens with `notes.html`.
3. Drag the speaker window to your own screen and press `F` on the deck page for fullscreen.

The two pages stay in sync. The chip at the top of the speaker page says "Synced with the deck" when they found each other. Either page can drive: arrow keys, the Next button and the slide numbers on the speaker page all move the deck.

If you prefer, open `notes.html` yourself from the same folder in the same browser. A different browser or a private window will not sync, because the pages talk through storage the browser shares only within one profile.

## If the window does not open

Browsers only allow a new window after a click or key press, and some block it anyway. The deck page then shows a toast that says to open `notes.html` next to the deck. Open it by hand, or allow pop-ups for the file or site and press `S` again.

## Use a clicker

A presentation clicker sends keys, so it works without setup. Next and previous move through build steps and slides, the period key blanks the screen, and F5 toggles fullscreen. Click the deck page once first so it has keyboard focus. The full list is in the [keyboard reference](../reference/keyboard.md).

## Use two monitors

Open the deck on the external display and press `F`. Keep the speaker page on your laptop. If the operating system mirrors the screens, switch to extended mode first.

## Switch between notes and marking

The speaker page has two modes for a talk, and the switch at the left of the top bar shows which one is on. Notes first, the default, puts the notes large in the middle of the page, the current slide with the drawing tools on the left, and the next slide and the slide list on the right. Mark puts the current slide large with its tools right under it, and the next slide and the notes, smaller but readable, beside it. Press `S`, or click the other half of the switch, to flip between them. The slide, the timer, the drawings and the marks stay as they are, and the first switch tells you the key.

Each mode remembers its own panel sizes and its own notes text size, so you can read large notes in Notes first and keep them small in Mark. The marking tools are under the current slide in both modes and in the top bar in Mark, one click or one key (`P`, `L`, `D`, `H`, `E`, `M`) away. The eraser (`E`) removes strokes and marks you drag over, `Delete` removes the selected or the last mark, the bin next to the tools (or `Shift+Delete`) clears the marks of the slide, and `Ctrl+Z` or `Cmd+Z` undoes; each removal offers Undo. The top bar keeps five things: the mode switch, the timer, Layout, the commands (`Ctrl K`) and Settings; help is `?`.

## Arrange the speaker page

Every panel (current slide, next slide, notes, slide list, drawing tools and the timer) can go anywhere. Drag the grip of a panel, the six dots next to its title, onto another panel: the highlighted part shows where it lands. Drop it near an edge of a panel to put it beside that panel, in the middle to stack it there as a tab, or at the edge of the page to give it a column or a row of its own. Esc cancels a drag. Stacked panels show tabs, and a tab can be dragged out again. Drag the lines between panels to resize them, or focus a line and use the arrow keys. A double click on a grip maximises its panel, and a second double click or Esc gives it back. Every move says what it did and offers Undo, and nothing typed, drawn or scrolled is lost.

Every panel has a head with Minimise (the chevron), which folds it to a slim bar that a click opens again, and Maximise. Without a mouse, open the command palette with `Ctrl+K` (`Cmd+K` on a Mac) and type, for example, `move notes left` or `minimise slide list`. The Layout button of the top bar (or `Shift+L`) opens the Layout window: Presets shows the built-in layouts as cards with a thumbnail, My layouts saves the current arrangement under a name and lets you apply, rename, delete, export, import and set one as default, Panels shows, hides, minimises and restores each panel, and View holds the views and the actions of a talk. Drop a panel on the tab bar of another to make it a tab there; a marker shows where it goes, and dragging a tab along a bar reorders it. Swap the sides is also `Shift+A`.

Press `A` to step through the arrangements: notes first, mark, balanced, stage (wide notes, small previews and a large clock), notes (a narrow preview and wide notes), preview (a wide preview), next slide (no current slide, for a laptop whose screen the audience sees) and notes only. `[` and `]` make the slide smaller or larger, and `N` shows or hides the next slide. The Layout section of the settings has the same choices, together with switches for the current slide, next slide, notes, timer and slide list. At least one of the current slide, the next slide and the notes always stays on.

A deck can suggest its own arrangement with a `presenter` block in the frontmatter, see [deck settings](../reference/format.md#deck-settings-frontmatter). A choice you made yourself always wins over the deck. `pnyx present --layout mark` opens the speaker page in an arrangement for that run only, and so does `?layout=mark` in the address. The rules of the sizes, the one-column windows, the stored layout tree and the order of these sources are in [presenter settings](../reference/presenter-settings.md#layout).

## Settings

The gear in the top bar opens the settings as a panel on the right, over the page, so nothing moves. Type in its search field to find a setting by its name or by one of its values, or jump to a section with the chips under the search field. Everything applies at once. A changed row has a mark on its left and a reset arrow, every section has Reset section, and "Reset all" at the bottom brings back every default. Each reset offers Undo. The groups are profile (Projector or Laptop, one click each), marks, pointer, laser, pen and highlighter, presenter, layout, deck, sync, and export and import. Every setting, with its values and default, is listed in [presenter settings](../reference/presenter-settings.md).

What the audience sees (marks, pointer, laser, pen, highlighter, progress bar, counter) comes from your settings and travels to the deck page with the sync, so the deck page needs no settings. Export settings saves `pnyx-settings.pnyx`, see [pnyx files](../reference/pnyx-files.md). Import takes that file by the file picker, by dropping it on the panel, or as pasted text. A file with a value that is not allowed is refused and the value is named, and nothing changes.

"Replay hints" shows the first-use hints again. The values are stored in the browser (see the [runtime contract](../reference/runtime-contract.md)), and a second window of the same browser follows a change at once.

The command palette (`Ctrl+K` or `Cmd+K`) finds every action and every value of every setting, shows the key of each and lists the ones you used last first. `?` opens the keyboard cheat sheet, grouped by area, with a search field and the settings you changed.

### Restyle the speaker page

The Skin setting has three looks for the speaker page: Calm (the appearance you chose, light or dark), Studio (dark, sharp corners and monospaced type) and High contrast (black, white and yellow, larger controls). The bar, menus, settings, palette, cheat sheet and panels read their shape, size, type and motion from `--pnx-ui-*` tokens and their colours from `--pnx-chrome-*` tokens, so a stylesheet of your own that sets them restyles the whole page. The tokens and the stable class names are listed in [presenter settings](../reference/presenter-settings.md#speaker-page-tokens-and-class-names). The deck the audience sees is not affected.

The browser tab of the speaker page reads `● Presenter: <title> (3/10)` and its icon carries a loud dot, so it is easy to find among many tabs: red while the timer runs, amber while it is paused, red with a white ring when the talk is over time, and grey before it starts.

## Watch your timing

The speaker page shows the elapsed time against the planned duration, the time on the current slide against its plan, and a chip that says how far you are ahead or behind. The plan comes from the `timing` of each slide. The timer reads Ready until your first step forward (or `T`, or the start button), so opening the page costs no time. `T` starts, pauses and resumes it, `R` resets it to Ready. Under the timer the page shows `slide 0:45 / plan 1:00` and the reason for the chip in words. The chip says whether you are ahead of, on track with or behind the plan, and why. After a jump it counts the slides you skipped and never calls skipped time a lead, see [presenter settings](../reference/presenter-settings.md#timer-and-pacing).

## Jump, blank and overview

Type a slide number and press Enter to jump there, on either page, with a small badge showing the digits (Esc or two seconds cancels). `G` or `O` opens the overview with every slide's number and title. `B` and `W` blank the audience screen. The speaker page then shows "Audience: black" (or white) in the top bar, and clicking that chip, or pressing `B` again, brings the slides back. The audience page shows no toast or label at any time while the speaker page drives it, and none in fullscreen.

## Notes at the lectern

Cue lines in the notes (`[do]`, `[ask]`, `[point 2]`, `[pause]`) show as marked lines in their own colour, so you see what to say and what to do at a glance. See [write speaker notes with cues](edit-a-deck.md#write-speaker-notes-with-cues).

Notes can grow to 56 px with A+, the `+` key or the settings, and the size is remembered. At a lectern 40 px or more reads well from a step back. Turn on Click to advance in the settings if you want a mouse click on the deck to move forward (right two thirds) and back (left third). With Remember last slide on, a reopened deck returns to its slide and the speaker page offers Start from slide 1.

## Point and draw

Pick a tool on the speaker page and use the preview of the current slide:

- Pointer: this is the tool when the page opens, and `P` switches it off and on. Your mouse arrow over the slide preview shows on the deck page as a clean arrow that moves smoothly, fades after 2 seconds without movement and hides when the mouse leaves the preview. It never takes clicks.
- Laser: a dot follows your pointer on the deck page and fades when you stop.
- Pen, highlighter and eraser: strokes appear on the deck page while you draw. They belong to the slide and come back when you return to it.
- Marks: click for a numbered pin, drag for a box. The mark in progress shows on the deck page while you draw it. See [mark up slides](mark-up-slides.md).
- `Z` undoes your last stroke, `Shift+Z` redoes it, `C` clears the slide, and the toast offers to bring it back.

A stylus works like a mouse, and fast strokes are smoothed.

## Keep the screen awake

The deck page asks the browser to keep the screen awake while it is open, where the browser supports it. A toast tells you when it worked.

## Share a link to a slide

The address always holds the current slide id, and the build step as `?step=`. Copy it to come back to the same place. `?mode=overview` opens the overview grid on load.

## Print or export a handout

Add `?print` to the deck address. All slides appear one after another without controls, ready for the browser's print dialog. `?static` turns off animations and transitions for a quiet run.

## Phones and tablets

A phone can show the deck page, with swipes and edge taps to move. It cannot run both pages in one browser the way a laptop can, so the speaker page works best on a laptop or tablet that has both pages open. Using a phone as a remote for a deck on another computer needs a server and is not part of the static pages.
