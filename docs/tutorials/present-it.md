# Present your deck

In this tutorial you build a small deck and present it with the speaker page: you open the two pages, switch views, drop marks while you rehearse, move with a clicker and put the deck on a second screen. It takes about ten minutes. You need Node 22.14 or newer and any modern browser. Nothing is installed: the commands run through `npx`, and you write `pnyx` instead of `npx @pnyx/cli` if you installed the command or [run from a clone](../how-to/install.md#run-from-a-clone). No server is needed.

The commands on this page are run by a test, and a second test drives a real browser through the key presses, so what you read is what happens.

## Build a deck to present

```sh
npx @pnyx/cli new speaker-tour --yes --template talk --title "Speaker page tour"
cd speaker-tour
npx @pnyx/cli build --no-lint
```

`build` writes `dist/index.html`, the deck for the audience, and `dist/notes.html`, the speaker page. The `--no-lint` skips the browser lint and the check for placeholder text, so the tutorial works on a machine without Chromium. Leave it out when you build a real talk, see [build a deck](../how-to/build-a-deck.md#what-stops-a-build).

## Open the deck and the speaker page

1. Open `dist/index.html` in a browser. Press the right arrow to move through the slides.
2. Press `S`. A second window opens with `notes.html`. A hint under the timer offers to start it. Click Got it.
3. Look at the connection chip in the bar of the speaker page. It says Live. Press the right arrow in either window and both follow.

The pages sync through the browser itself, so both must be open in the same browser profile. If the second window is blocked, the deck shows a toast. Open `dist/notes.html` yourself in another tab of the same browser. See [present with the speaker page](../how-to/present.md#if-the-window-does-not-open).

## Switch the view

The speaker page opens in the presenter view: the current slide, the notes, the next slide and the slide list. Press `Shift+L` for the layout switcher and pick Mark: the slide grows and the notes move beside it. Press `S` to flip back to Notes first. Press `V` on the speaker page to go on to the deck itself.

The address holds the view. `notes.html?mode=deck` opens the deck, so you can bookmark the view you rehearse in. The command palette (`Ctrl+K`) has "Copy link to this view".

## Drop marks while you rehearse

A mark is a numbered pin or box on a slide that says "fix this later". Go to the second slide and press `M`. A pill says "Click to drop a pin, drag to draw a box".

1. Click on the slide preview. A pin with the number 1 appears. On the deck page the audience sees it too.
2. Press `Esc` to leave mark mode, then click the Marks tab next to Notes. The pin is listed with its number.

Marks are free: a click drops a pin wherever you click and a drag draws a box, there is no note to type. While you drag, the growing box shows on the deck page, so the audience sees what you are about to mark.

Marks are kept per slide in your browser. The audience page shows them too unless you turn off "Show marks on the audience page" in the settings. To hand the marks to an agent, use the buttons on the Marks tab, see [mark up slides](../how-to/mark-up-slides.md).

## Open the deck in a window of its own

To show only the slides, in a window with no tabs and no address bar, run `npx @pnyx/cli present` in the deck folder. It opens the deck in Chrome, Edge or Brave as an app window and the speaker page in your default browser. With another browser it opens a normal window and says so. See [present in a window of its own](../how-to/present-in-a-window.md).

## Use a clicker

A presentation clicker sends keys, so nothing needs setup. Click the deck page once so that it has focus, then press the clicker's next button. It sends Page Down on most models and moves to the next build step or slide. The period key blanks the screen and the same key brings it back. The full list is in the [keyboard reference](../reference/keyboard.md).

## Use a second screen

Drag the deck window to the projector or shared screen and press `F` for fullscreen. Keep the speaker page on your laptop. If the system mirrors the screens, switch it to extended mode first. The command palette and the View tab of the Layout window on the speaker page have "Open deck on second screen" for a deck window that is not open yet.

## Watch the time

The speaker page shows the elapsed time against the planned duration and a chip that says whether you are on track. `T` pauses the timer and `R` resets it. The plan comes from the `timing` of the slides, see [the deck format](../reference/format.md#fields-every-slide-has).

## Where to go next

- Settings, drawing tools and the handout are in [present with the speaker page](../how-to/present.md).
- To change the deck while you rehearse, use `npx @pnyx/cli dev`, see [edit a deck](../how-to/edit-a-deck.md).
- How the two pages stay in step is in the [sync protocol](../reference/sync-protocol.md).
