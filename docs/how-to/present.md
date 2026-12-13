# Present with the speaker page

Use the speaker page to see the notes, the next slide and your timing while the audience sees only the deck.

## Pick a view

There are three views:

- Deck: the audience page. It shows the slide only, and the controls wait in a corner (see below).
- Presenter: for two screens. The speaker page with the current slide, the notes, the next slide and your timing.
- Split: for one screen. A big current slide with the notes underneath it, and the next slide and the slide list on the right. Use it on a laptop without a second monitor, or to rehearse. The speaker page shows the Presenter view; a layout such as Mark or Preview gives a similar arrangement there.

`V` on the speaker page goes to the deck. On the speaker page the views are also in the command palette (`Ctrl+K`) and in the View tab of the Layout window, together with "Copy link to this view", "Open deck on second screen" and "Print handout". The address holds the view: `?mode=deck`, `?mode=presenter` or `?mode=split`. Open a link to `notes.html?mode=deck` and you land on the deck with the same slide and step, so a link can point at any view. `?hide=ui` hides the bars for a recording.

## Show the controls on the deck page

The deck page is clean by default: no view switch, no slide counter, no buttons, so a projector, a shared window or the window of `pnyx present` shows the slide and nothing else. The controls live in the bottom corner opposite the pnyx mark (bottom left with the default mark). Move the mouse into that corner and three quiet dots appear. Hover them and the controls open. They hide again about 2.5 seconds after the pointer leaves. On a touch screen, tap the corner to open them and tap it again to close. With the keyboard, Tab shows them and moving focus away hides them. Every shortcut works while they are hidden, see the [keyboard reference](../reference/keyboard.md). The help (`?`) mentions the corner.

The setting "Deck controls" (under More in the presenter settings) changes this: "Corner only" is the default, "After 2 s", "After 3 s" and "After 5 s" show the controls on any movement and hide them after that rest, and "Always shown" keeps them visible. The progress bar and the watermark are not affected. Print and PDF export never contain the controls.

## Open both pages

For a deck window without tabs or an address bar, run `npx @pnyx/cli present`, see [present in a window of its own](present-in-a-window.md). The steps below open the built files by hand.

1. Open `index.html` in a browser window and put it on the projector or shared screen.
2. Press `S` on the deck page, or use the speaker button in the corner. A second window opens with `notes.html`.
3. Drag the speaker window to your own screen and press `F` on the deck page for fullscreen.

The two pages stay in sync. The connection chip in the bar of the speaker page says Live when they found each other, Connecting while it looks, and Offline when no deck page answers. Click it for the details and a Reconnect button. Either page can drive: arrow keys, the Next button and the slide numbers on the speaker page all move the deck.

If you prefer, open `notes.html` yourself from the same folder in the same browser. A different browser or a private window will not sync, because the pages talk through storage the browser shares only within one profile.

## If the window does not open

Browsers only allow a new window after a click or key press, and some block it anyway. The deck page then shows a toast that says to open `notes.html` next to the deck. Open it by hand, or allow pop-ups for the file or site and press `S` again.

## Use a clicker

A presentation clicker sends keys, so it works without setup. Next and previous move through build steps and slides, the period key blanks the screen, and F5 toggles fullscreen. Click the deck page once first so it has keyboard focus. The full list is in the [keyboard reference](../reference/keyboard.md).

## Use two monitors

Open the deck on the external display and press `F`. Keep the speaker page on your laptop. If the operating system mirrors the screens, switch to extended mode first.

## Choose a layout

The layout chip in the bar shows the name of the layout in use, with an amber dot once you changed it. Click it, or press `Shift+L`, for the switcher: pinned layouts (`Alt+1` to `Alt+9`), recent ones, your own, those of the project and the built in ones. Notes first, the default, puts the notes large in the middle, the current slide with the tools on the left, and the next slide and the slide list on the right. Mark puts the current slide large with its tools, and the next slide and the notes beside it. The others are Notes left, Balanced, Stage, Notes, Preview, Next slide, Notes only, Minimal and Ultrawide. Every switch offers Undo, and the slide, the timer, the drawings and the marks stay as they are.

`Shift+Alt+L`, or Open layout window in the switcher, opens the Layout window. Layouts shows every layout as a card with a thumbnail: click a card to apply it, pin it with the star, and use its three dot menu to rename, duplicate, move, set as default or delete it. Panels shows, hides and restores each panel and has Swap the sides and Reset layout. View holds the views and the actions of a talk. To keep your own arrangement, use Save as new, or Save once you changed a layout of your own. With `pnyx dev` a layout is a file, see [save presenter layouts as files](save-presenter-layouts.md).

## Arrange the speaker page

Every panel (current slide, next slide, notes, slide list and marks) can go anywhere. Drag the header of a panel, or the six dots next to its title, onto another panel: a tinted rectangle shows where it lands. Drop it on a third of a panel to put it beside that panel, in the middle to stack it there as a tab, on a tab row to make it a tab at that place, or at the edge of the page to give it a column or a row of its own. Esc cancels a drag. Drag the lines between panels to resize them; they stop at the smallest size a panel needs. Push a line well past that size and release to fold the panel to a slim rail at the side, and click the rail to bring it back. When the window is too small, the panel that matters least folds by itself and comes back when the window grows. Every move says what it did and offers Undo, and nothing typed, drawn or scrolled is lost.

Every panel head has Minimise (the chevron) and Maximise, and a right click opens its menu. When a panel gets narrow, its secondary buttons move into the three dot menu of the head.

The toolbar with the tools sits with the current slide. Drag its grip to the bottom, top, left or right edge of the slide panel, or use its three dot menu, which also holds the black screen, the white screen and the overview. Right click the bar, or run Arrange bar and toolbar from the palette, to drag the items of the bar and the tools into another order; the Bar tab of the settings does the same. The eye in the bar shows or hides the next slide, and the head of the Next panel flips between one slide and a strip of the next two to four.

A deck can suggest its own arrangement with a `presenter` block in the frontmatter, see [deck settings](../reference/format.md#deck-settings-frontmatter). A choice you made yourself always wins over the deck. `pnyx present --layout mark` opens the speaker page in an arrangement for that run only, and so does `?layout=mark` in the address. The rules of the sizes, the stored layout tree and the order of these sources are in [presenter settings](../reference/presenter-settings.md#layout).

## Settings

The gear in the bar, `,` or `Ctrl+,` opens the settings. The sidebar has Appearance, Timer, Bar, Pointer and laser, Marks, Note cues, Presenter and deck, Layout, Sync and files, and Shortcuts, each with the number of settings you changed. Type in the search field (`/` focuses it) to find a setting in any tab, or type `@modified` to list what differs from the defaults. Everything applies at once. A changed row has an accent bar on its left and a reset arrow, and "Reset all" in the sidebar brings back every default. Each reset offers Undo. Every setting, with its values and default, is listed in [presenter settings](../reference/presenter-settings.md).

What the audience sees (marks, pointer, laser, pen, highlighter, progress bar, counter) comes from your settings and travels to the deck page with the sync, so the deck page needs no settings. The Sync and files tab exports `pnyx-settings.pnyx`, see [pnyx files](../reference/pnyx-files.md), and imports that file by the file picker or by dropping it on the tab. A file with a value that is not allowed is refused and the value is named, and nothing changes.

The values are stored in the browser (see the [runtime contract](../reference/runtime-contract.md)), and a second window of the same browser follows a change at once.

The command palette (`Ctrl+K` or `Cmd+K`) finds every action and every setting, shows the key of each and lists the ones you used last first. `?` opens the keyboard sheet.

### Look and size

Appearance has the theme (Graphite, the default, Midnight, Paper, or Auto to follow the system), the accent colour, the density, the display size and the notes text size. `Shift+D` cycles the themes. Display size scales the whole page for the width of your screen: Auto reads the window, and 1280, 1440, 1728, 2560 and 3440 fix the scale. The speaker page reads its colours, sizes and motion from `--pnx-ui-*` tokens. The deck the audience sees is not affected.

The browser tab of the speaker page carries the state of the timer and of the connection in its title, for example `▶ 12:04 · Presenter: <title> (3/10)`, with `Connecting · ` or `Error · ` in front while the link is not live, and its icon carries a dot in the colour of the connection, so it is easy to find among many tabs.

## Watch your timing

The timer sits in the middle of the bar. It shows the elapsed time large and the time left small, and does not run until you start it: press Start, press `T`, or set the Timer tab to start with the first slide change or the first key, which each say so in a toast. On the first visit a hint under the timer offers Start now and Start by itself. `T` pauses and resumes, `Shift+T` resets with Undo, and a click on the time opens a menu with Finish talk, the modes (elapsed and remaining, elapsed, remaining, planned against actual, wall clock, per slide, none) and the start choice.

Every slide has a time budget: a value you set, a `[time 2m]` cue in its notes, or a share of the planned duration. The ring next to the timer shows the time left on the slide, the strip under the bar shows every slide as a segment, and the chip in the notes head opens a popover with minus 15 seconds, plus 15 seconds, plus one minute and Auto. The pace chip says whether you are ahead, on track or behind, and never calls skipped time a lead. The Timer tab holds the planned duration, the budget mode and a table of every slide, see [presenter settings](../reference/presenter-settings.md#timer-and-pacing).

## Jump, blank and overview

Type a slide number and press Enter to jump there, on either page, with a small badge showing the digits (Esc or two seconds cancels). `G` or `O` opens the overview with every slide's number and title. `B` and `W` blank the audience screen. The speaker page says so in a toast, and pressing `B` again, or the same entry in the toolbar menu, brings the slides back. The audience page shows no toast or label at any time while the speaker page drives it, and none in fullscreen.

## Notes at the lectern

Cue lines in the notes (`[do]`, `[ask]`, `[point 2]`, `[pause]`) show as marked lines in their own colour, so you see what to say and what to do at a glance. See [write speaker notes with cues](edit-a-deck.md#write-speaker-notes-with-cues).

Notes can grow to 56 px with A+ in the notes head, the `+` key or the settings, and the size is remembered. A click on the size between A- and A+, or `0`, resets it. At a lectern 40 px or more reads well from a step back. Turn on Click to advance in the settings if you want a mouse click on the deck to move forward (right two thirds) and back (left third). With Remember last slide on, a reopened deck returns to its slide and the speaker page offers Start from slide 1.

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

A phone can show the deck page, with swipes and edge taps to move. The speaker page also works on a tablet and a phone. Below 1000 px wide it shows the current slide across the top with the notes, the next slide and the slide list below. Below 700 px it shows one panel at a time, with a bar at the bottom: Slide, Notes, Next and List, and large Previous and Next buttons. It cannot run both pages in one browser the way a laptop can, so use it with the deck open in the same browser, for example on a tablet. Using a phone as a remote for a deck on another computer needs a server and is not part of the static pages.
