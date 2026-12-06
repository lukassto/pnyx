# Present in a window of its own

Use `pnyx present` to show the deck in a window that looks like a small app: only the slides, the native window frame with close, minimise and maximise, no tabs and no address bar. The speaker page opens in your default browser.

## Open the deck window

```sh
npx @pnyx/cli present
```

`present` builds the deck like [`dev`](edit-a-deck.md), serves it, opens the deck window and opens the speaker page in your default browser. It rebuilds and reloads on every save. It prints one line that says which browser it chose, and the same deck and speaker links that `dev` prints.

With the default profile, closing the deck window ends the command on Windows and Linux. On macOS a browser keeps running after its last window is closed, so press Ctrl+C there. Ctrl+C always stops the server, closes the window and removes the temporary profile.

## Which browser opens

`--browser auto` is the default and takes the first of these that is installed: Chrome, Edge, Brave, Firefox, Safari, and last the default browser of the system.

| Browser | What you get |
| --- | --- |
| Chrome, Edge, Brave | An app window: slides, window frame, title and icon of the page, no tabs and no address bar. |
| Firefox | No app mode. A normal window, or with `--fullscreen` its kiosk mode (no controls at all, quit it with Ctrl+C in the terminal). |
| Safari | No app mode and no window options. A normal window. Press Ctrl+Cmd+F for fullscreen. |
| `default` | The default browser of the system opens a normal window, as `dev --open` does. |

When the window is not an app window, `present` says so in one line and names the options that give one. Name a browser with `--browser chrome`, `edge`, `brave`, `firefox`, `safari` or `default`. A named browser that is not installed is an error, not a silent fallback.

A browser that pnyx does not find, or a portable install, is given by its full path:

```sh
npx @pnyx/cli present --browser chrome --browser-path "/opt/chrome/chrome"
```

`--browser-path` works with `chrome`, `edge`, `brave` and `firefox`. Where pnyx looks is listed in `config/defaults.yaml` under `app.present`: the usual install folders on macOS and Windows, and the command names on Linux.

## Size, position and fullscreen

```sh
npx @pnyx/cli present --fullscreen --position 1920,0
```

- `--size 1280,720` sets the window size in pixels. The default is 1280 by 720.
- `--position x,y` puts the window at a place on the desktop. A second screen to the right of a 1920 pixel wide main screen starts at `1920,0`. A screen to the left or above has negative values.
- `--fullscreen` opens the window fullscreen on the screen that holds its position.

Size and position work with Chrome, Edge and Brave. The other browsers ignore them and say so.

## Profile: own or shared

`--profile temp` is the default. The browser starts with a throw-away profile in the temporary folder of the system, made for this run and removed when it ends. That is what makes the window options apply even when the browser is already running, and what lets `present` stop the browser it started. The profile has no logins, no extensions and no history, and a first start can be a little slower.

`--profile none` joins the browser that is running. A new window opens in it at once, but the browser may ignore size, position and fullscreen, and `present` never stops it. Press Ctrl+C to end the command.

## The speaker page

The speaker page opens in your default browser as a normal tab, because it needs no special window. `--no-speaker` leaves it out. The link is printed either way.

## Safety

- Only the browsers in the config and the file you give with `--browser-path` are started, always with an argument list and never through a shell.
- The window opens a link to the local server only. Any other address is refused.
- No remote debugging port is opened and the browser sandbox stays on.
- The link has the access token in its fragment, as `dev` prints it. The browser process holds that link in its command line while the window is open, so other programs of your user can read it, as they can read the terminal output.

## If the window does not open

- A browser installed in an unusual place needs `--browser-path`.
- On Linux, a Chromium from Snap or Flatpak can refuse the temporary profile folder. Use `--profile none`, or a Chrome from a package.
- If the browser ends a moment after the start, `present` says so and keeps serving. The window may live on in another process. Open the printed deck link by hand if it does not, and press Ctrl+C when you are done.
- Brave and other browsers can show their own bubbles over the first slide, for example an offer to translate the page. Dismiss them before you start.

See [present with the speaker page](present.md) for the two pages, the views and the settings, and the [CLI reference](../reference/cli.md#present) for every option.
