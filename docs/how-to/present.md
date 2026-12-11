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

## Settings

The gear in the top bar opens the settings. Everything applies at once and every row has a reset arrow that shows when the value is not the default:

- Profile: Projector (bolder lines, larger pin and laser, a short laser trail, a thicker highlighter) or Laptop (the defaults), one click each, with undo.
- Marks: whether marks show on the deck, the marker colour (six presets or a typed `#rrggbb`), the box outline, the pin size and whether pins carry numbers. Under More: whether marks show while you draw them, the box fill, fading marks off the deck after 5, 10 or 30 seconds, and clearing them from the deck when the slide changes. The marks stay in your list.
- Pointer: whether your mouse pointer shows on the deck, its style (arrow, dot, ring, cross), colour and size. Under More: how long it stays and a trail.
- Laser: colour and size, and under More a trail and how long the dot stays.
- Pen and highlighter: pen colour, pen width, highlighter width and smoothing. Under More: the other three pen colours, highlighter strength, whether drawings stay on their slide or go when you move on, and whether drawings show on the deck.
- Presenter: appearance (auto, light, dark, independent of the deck theme), the theme when the page carries several, notes text size, what the timer shows, the pacing hint, the next slide preview and the density (comfortable or compact). Under More: the planned minutes, reduce motion, the start view used when the address has no `?mode`, when the cursor hides and how the controls of the deck show (corner only, after a rest, or always), whether held keys speed up, swipes and edge taps, and the colour of the blank screen.
- Deck: the progress bar and the slide counter.
- Sync: the state of the connection and the way it is connected, with Reconnect.
- Export and import: the settings file.

What the audience sees (marks, pointer, laser, pen, highlighter, progress bar, counter) comes from your settings and travels to the deck page with the sync, so the deck page needs no settings. Every setting is listed in [presenter settings](../reference/presenter-settings.md). Export settings saves `pnyx-settings.pnyx`, see [pnyx files](../reference/pnyx-files.md). Import takes that file by the file picker, by dropping it on the panel, or as pasted text. A file with a value that is not allowed is refused and the value is named, and nothing changes.

"Reset all" brings back the defaults, with an undo. "Replay hints" shows the first-use banner again. The values are stored in the browser (see the [runtime contract](../reference/runtime-contract.md)), and a second window of the same browser follows a change at once.

## Watch your timing

The speaker page shows the elapsed time against the planned duration, the time on the current slide against its plan, and a chip that says how far you are ahead or behind. The plan comes from the `timing` of each slide. The timer reads Ready until your first step forward (or `T`, or the start button), so opening the page costs no time. `T` starts, pauses and resumes it, `R` resets it to Ready. Under the timer the page shows `slide 0:45 / plan 1:00` and the reason for the chip in words. After a jump the chip counts the slides you skipped and never calls skipped time a lead, see [presenter settings](../reference/presenter-settings.md#timer-and-pacing).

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

## Read the pacing message

Next to the timer, the speaker page says whether you are ahead of, on track with, or behind the plan, and why: earlier slides ran short, earlier slides ran over, or the current slide is past its planned time.

## Print or export a handout

Add `?print` to the deck address. All slides appear one after another without controls, ready for the browser's print dialog. `?static` turns off animations and transitions for a quiet run.

## Phones and tablets

A phone can show the deck page, with swipes and edge taps to move. It cannot run both pages in one browser the way a laptop can, so the speaker page works best on a laptop or tablet that has both pages open. Using a phone as a remote for a deck on another computer needs a server and is not part of the static pages.
