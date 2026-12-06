# 0060: `pnyx present` shows the deck in an app window

Status: Accepted

Related: Extends [0057](0057-application-layer-package.md) and [0058](0058-yaml-config-for-environment-and-design-values.md).

## Context

`dev --open` opens the speaker page in a normal tab. A talk wants the deck itself in a window that looks like a small app: the slides, the native frame with close, minimise and maximise, no tabs and no address bar. Chromium browsers have that as `--app=<url>`. Firefox and Safari have no app mode. A browser that already runs hands a new launch to the running process, which then ignores window flags such as size, position and fullscreen, unless the new launch has a user data folder of its own.

## Decision

- A command `pnyx present [deck]` builds, serves and rebuilds like `dev` (it calls `devService`), opens the deck window and opens the speaker page in the default browser, unless `--no-speaker`. The options are `--browser auto|chrome|edge|brave|firefox|safari|default`, `--browser-path`, `--profile temp|none`, `--fullscreen`, `--position x,y`, `--size w,h` and `--no-speaker`.
- Chrome, Edge and Brave get `--app`. Firefox gets `-new-window`, or `-kiosk` with `--fullscreen`. Safari gets `open -a Safari`. `default` uses the opener of `dev --open`. `auto` takes the first installed browser in the order of the config (Chrome, Edge, Brave, Firefox, Safari) and ends at the system default. A browser that is no app window prints one line that says so and how to get one. A named browser that is missing is an error with exit code 4.
- The logic is in `@pnyx/app`: the browser table and the install paths come from `config/defaults.yaml` (`app.present`), `src/present/` holds the pure parts (find, plan, argument lists, the check of the URL, the window lifecycle) and `services/present.ts` joins them with `devService`. A narrow `WindowLauncherPort` (platform, environment, find an installed program, make and remove a private profile folder, start a program from an argument list) has the real adapter in `@pnyx/app/node` and a fake in `@pnyx/app/testing`. The CLI command only parses flags.
- The default profile is a throw-away folder under the temp folder of the OS, made with mode 0700 and removed when the command ends, so the window flags always apply and the browser is a process that pnyx owns. `--profile none` joins the running browser, passes the flags anyway, never stops that browser and says so.
- When the browser process of an own profile ends, the server stops, if the process lived longer than `app.present.mergedMs`. A process that ends sooner is reported and the server keeps running, because the window may belong to another process. Ctrl+C and SIGTERM stop the browser (SIGTERM, then SIGKILL after `stopGraceMs`) and remove the profile.
- Safety: a browser is started only from the fixed paths of the config or from `--browser-path` (an absolute path to an existing file, only with a named browser), always through `spawn` with an argument list and no shell. The URL must be the local deck URL as the server prints it, checked by parsing it. No remote debugging port and no `--no-sandbox`.
- The deck and the speaker page get a favicon, the pnyx mark on a rounded square in the colours of the deck, as a data URI of about 400 bytes, and `<meta name="theme-color">` with the background colour of the scheme the page opens in. The CSP does not change, because `img-src` already allows `data:`. There is no manifest and no service worker.

## Deviations from the research

- The port is called `WindowLauncherPort`, because `BrowserPort` is the Playwright port of the services.
- The page `<title>` stays the deck title and the speaker page title stays as it was. The app window shows the title of the page, and the runtime already sets it to the deck and the slide title. A suffix would change every page for no gain.
- `theme-color` is one tag, not a light and a dark pair. The scheme of a deck is fixed when it is rendered (`data-scheme`), not chosen by `prefers-color-scheme`, so a pair of media tags would tint the frame wrongly.
- The favicon uses the deck colours instead of the `prefers-color-scheme` style of `assets/logo/favicon.svg`, so it fits the window frame of the deck and not the theme of the browser.
- `--disable-extensions` is not passed: a new profile has none. `--disable-features=Translate` is passed to Chromium with an own profile so that a translate bubble does not cover the first slide.
- `--profile` takes `temp` and `none`, not `shared` and `own`: the names say what happens to the folder.

## Consequences

- Closing the window ends the command only where the browser process ends with its last window. Measured with Brave 151 on macOS: the process keeps running without a window, as macOS applications do, so there only Ctrl+C ends the command. It quits the browser it started, which is an own process with an own profile. This is stated in the help, in the printed notes and in the how-to. Windows and Linux are expected to end the process and are not measured here.
- The browser process holds the deck URL with the token in its command line while the window is open. `dev --open` passes the same URL to the opener for a moment, and the terminal shows it, so the token is no more exposed to the user than before, but it lasts longer in the process list. A one-time launch address would remove it and needs a change in the server.
- A first start of a new profile is a little slower than joining a running browser, and a Chromium from Snap or Flatpak can refuse a profile folder outside its sandbox. `--profile none` is the way out.
- Brave may show its own bubbles in a new profile. The flag for the translate bubble that Chromium knows does not remove Brave's.
- Not part of this decision: a manifest or a PWA install, Electron or Tauri, a launcher app for macOS, a window for the speaker page and screen selection by name.
