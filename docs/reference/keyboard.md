# Keyboard

Keys of the deck page and the speaker page. The tables say which page takes a key. The deck page shows this list with `?`, the speaker page with `?`. Both lists are generated from one key map, and a test checks that every row below is in the help.

Modifier combinations (Ctrl, Cmd, Alt) are never taken, so browser shortcuts keep working. The speaker page has these exceptions: Alt with 1 to 9 applies a pinned layout, Shift+Alt+L opens the Layout window, Ctrl+K or Cmd+K opens the command palette, Ctrl+comma or Cmd+comma opens the settings, and Ctrl+Z or Cmd+Z undoes the last stroke or mark (with Shift it redoes, like Z and Shift+Z). Keys are ignored while an input, a textarea or editable text has focus, while an input method editor is composing text, and while a settings or menu panel has focus (arrow keys work inside the panel). With a button or link focused, Enter and Space activate it, and every other key still works.

## Held keys

Holding a navigation key repeats slowly at first (one step per second) and speeds up to one step every 150 milliseconds. With "Held keys speed up" off it repeats at one step every 400 milliseconds. Other keys act once per press. The B key shows the colour set under "Blank screen" and W shows the other one.

## Navigation and screen

| Key | Action | Pages |
| --- | --- | --- |
| Right, Down, Page Down, Space, Enter | Next build step, then next slide | both |
| Left, Up, Page Up, Shift+Space, Backspace | Previous step or slide | both |
| Home, End | First or last slide | both |
| B, period | Black screen, press again or navigate to return | both |
| W, comma | White screen. On the speaker page comma opens the settings and W alone is the white screen | both |
| F, F5 | Fullscreen | both |
| G, O | Overview grid: every slide with its number and title, the current one marked | both |
| 0 to 9, then Enter | Go to the typed slide number (PowerPoint style) | both |
| V | Switch the view: deck, presenter, split | both |
| S | Open the speaker window | deck |
| U | Open or close the demo of the slide on show: a window, or the page inside the deck, see [demo slides](../how-to/embed-video-and-demos.md) | both |
| K | Play or pause the video of the slide on show, or load a player of YouTube or Vimeo (on the speaker page it only reminds you to press K on the deck page) | both |
| Shift+P, Pause | Pause or resume the motion of the slides: loops, travelling packets and timed steps hold still on every page and go on from where they stopped. Pausing the talk timer pauses the motion too | both |
| ?, F1 | Keyboard help | both |
| Esc | Close the topmost layer: menu or settings, help, overview, then back from a drawing or mark tool to the pointer, then a blank screen | both |

A focused video keeps Space and the left and right arrows for itself, so clicking a video and pressing Space plays it instead of moving to the next slide. Click outside the video to give the keys back to the deck. While a demo is open in the deck, the keys go to the demo once you click into it, so the Back bar of the deck is the way out then.

Every key works while the controls of the deck page are hidden, which is the default. Tab moves focus into them and shows them, see [show the controls](../how-to/present.md#show-the-controls-on-the-deck-page).

On a `steps` slide with `animate: pulse` or `travel` and `drive: click`, each build step lights the next step of the flow. A flow with `drive: auto` moves by itself and holds while the speaker timer is paused (T on the speaker page), see [steps](format.md#steps).

Clickers usually send Page Up and Page Down, sometimes arrows or Space. Many send the period key for a black screen and F5 or Esc to start and end a show. All of these are mapped.

In the overview (G or O on either page), arrow keys move the selection, Home and End select the first and last slide, Page up and Page down move by one visible page of rows, and Tab and Shift+Tab step through the slides without leaving the overview. Enter, Space or a click opens the slide. Esc or a click on the background closes it and returns the focus to where it was. The page behind the overview is inert while it is open. The Slides tab of the speaker page shows the same thumbnails with their titles.

### Go to a slide by number

Type the digits of a slide, then press Enter: `1`, `2`, Enter opens slide 12. A small badge shows the digits on the speaker page, and a subtle one in the corner of the deck page. Esc cancels, and so does two seconds without a key. Backspace removes the last digit. A number past the last slide goes to the last slide, and `0` goes nowhere. Enter without digits keeps its normal job and goes forward. On the speaker page the keys 1 to 4 stay pen colours while the pen or highlighter is active and no number is being typed, and are digits for Go to slide otherwise.

## Drawing and marks on the speaker page

| Key | Action | Pages |
| --- | --- | --- |
| P | Mouse pointer: your mouse arrow is shown on the deck page while you move over the slide. This is the tool when the page opens | speaker |
| L | Laser pointer, shown on the deck page as a dot that fades | speaker |
| D | Pen | speaker |
| H | Highlighter | speaker |
| E | Eraser: drag over strokes and marks to remove them, each removed mark offers undo | speaker |
| M | Marks: click for a numbered pin, drag for a box, anywhere on the slide | speaker |
| X | Show or hide the marks on the preview | speaker |
| 1 to 4 | Pen colour (with the pen or highlighter active, otherwise these are digits for Go to slide) | speaker |
| Z | Undo your last stroke or mark on this slide | speaker |
| Shift+Z, Y | Redo what you undid, until you draw again | speaker |
| C | Clear the drawings of this slide (the toast offers undo, marks stay) | speaker |
| Delete | Delete the selected mark, or the last mark of this slide when none is selected (Backspace does the same while a mark is selected) | speaker |
| Shift+Delete | Clear the marks of this slide; the toast offers undo. The palette clears this slide or all slides | speaker |

A click on a pin or a box selects it (an outline and a round x appear), Del or Backspace removes it, and Esc deselects without deleting. Pressing the key of a drawing or mark tool again returns to the pointer. Pressing `P` again switches the pointer off. Delete or Backspace on a focused mark or list row deletes that mark, and the toast offers undo. Backspace only goes to the previous slide when no mark has focus.

## Notes, tabs and editing

| Key | Action | Pages |
| --- | --- | --- |
| + or =, - | Larger or smaller notes text | speaker |
| T | Start, pause or resume the timer. Shift+T resets it, Shift+D cycles the themes of the speaker page | speaker |
| R | Reset the timer, like Shift+T | speaker |
| Alt+1, Alt+2, Alt+3 | Apply the first, second or third pinned layout; Alt+4 to Alt+9 apply the others | speaker |
| Shift+E | Edit the notes of this slide (only with `pnyx dev`) | speaker |
| S | Switch between the two layouts of a talk, Notes first and Mark, see [choose a layout](../how-to/present.md#choose-a-layout) | speaker |
| Ctrl+K, Cmd+K | Command palette: search and run any action or setting, with the key of each and the recent ones first | speaker |
| Shift+L | Layout switcher: pinned, recent, own and built-in layouts. Shift+Alt+L opens the Layout window (L alone is the laser) | speaker |
| A | Next built-in layout: notes first, notes left, mark, balanced, stage, notes, preview, next slide, notes only, minimal, ultrawide | speaker |
| Shift+A | Swap the sides of the layout | speaker |
| [ and ] | Preview one step narrower or wider (`<` and `>` do the same, for keyboards where a bracket needs Alt) | speaker |
| N | Show or hide the next slide | speaker |
| Shift+Page Down, Shift+Page Up | Scroll the notes by a page. Plain Page Down and Page Up do it too while the notes run on, see [long notes](presenter-settings.md#long-notes) | speaker |

In the command palette, Up and Down choose, Enter runs and Esc closes. The `?` cheat sheet has a search field of its own and closes with Esc. The tab list also takes Left and Right arrows when focused. The layout keys change the same settings as the Layout section of the settings, see [layout](presenter-settings.md#layout). A resize handle that has focus takes the arrow keys for itself, so they move the handle and not the slide.

## Touch

On the deck page, tap the bottom corner opposite the pnyx mark to show or hide the controls (the tap does not turn the slide). Swipe left or right to change slides, or tap the outer 12 percent of the screen on either side ("Swipe and edge taps" in the settings switches both off). On the speaker page a tap with the Marks tool drops a pin and a drag draws a box.
