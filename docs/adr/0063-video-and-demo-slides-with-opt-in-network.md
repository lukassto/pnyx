# 0063: Video and demo slides with opt-in network access

Status: Accepted

Related: Extends [0009](0009-safe-rendering.md), [0023](0023-csp-static-pages.md) and [0061](0061-quiet-deck-controls.md). Uses [0058](0058-yaml-config-for-environment-and-design-values.md).

## Context

Talks show recordings and running apps. A deck had no slide for either, and a deck contacts no host by design: the page policy is `default-src 'none'` and `connect-src 'none'`. A video from YouTube or Vimeo and an app on `localhost` both need a frame, so they need the policy to change. The change has to be the owner's decision, not the deck's: a deck is the file that an agent writes and a stranger can send.

## Decision

- Two new slide types in the one schema. `video` takes exactly one of `src` (an mp4 or webm file of the deck folder), `youtube` or `vimeo`, with `poster`, `start`, `end`, `autoplay`, `muted`, `loop`, `caption` and `frame`. `demo` takes `url`, `mode` (`window` or `embed`), `app`, `text`, `qr` and `kicker`. Cards get an optional `image`.
- Ids are never free text. A YouTube id is 11 characters of `[A-Za-z0-9_-]`, a Vimeo id is digits and its hash is hex. A pasted link is accepted and reduced to the id, and only for the known hosts, over https, without a user name. The address of a player is built from the checked id and whole numbers, never from the value that was written.
- Network access is off by default. The owner names hosts with `--accept-network <list>` on `build`, `dev`, `present`, `serve` and `lint`, with `network.accept` in `pnyx.config.yaml` or with `PNYX_ACCEPT_NETWORK`. The flag beats the environment, the environment beats the file. It is not a field of `deck.md`: a `network` key in a deck is `E_SCHEMA_UNKNOWN_FIELD`. The MCP tools never set it, and the skill tells an agent to ask the person.
- A `pnyx.config.yaml` in or above the folder of a deck can come with a deck from a stranger. The project file may therefore name only the presets `youtube` and `vimeo`. An exact origin in it is ignored with `E_TRUST_NET_CONFIG_IGNORED`, which names the file and the entry and says to use the flag. Exact origins come from the flag or `PNYX_ACCEPT_NETWORK`. There is no user-level config file to read, so those two are the only sources. `E_TRUST_NET_ACCEPTED` names the source of each host.
- A deck at the trust level `custom` never gets a frame. Its accepted hosts are ignored, its slides are links, and `E_TRUST_NET_CUSTOM_REFUSED` says so. The runtime and `dev`, `present` and `serve` refuse to frame the origin that serves the deck: the runtime compares the origin of the address with the origin of the page, and the commands refuse an accepted host that is their own address and port (`E_CLI_NET_OWN_ORIGIN`).
- An entry is the preset `youtube` (`https://www.youtube-nocookie.com`), `vimeo` (`https://player.vimeo.com`) or one exact origin. Plain `http` is for `localhost`, `127.0.0.1` and `[::1]` only. An https host must be a name made of proper labels that no browser reads as a number: numeric and hex hosts, IP literals and empty labels are refused. Wildcards, paths, user names and an all-https switch do not exist (`E_TRUST_NET_HOST_INVALID`).
- The page policy gets one more rule, `frame-src`, with the origins that a slide uses and the owner accepted, on the deck page only. A page without such a slide keeps the exact policy it had before. The deck page also gets `<meta name="referrer" content="strict-origin-when-cross-origin">`, because YouTube refuses a player without a referrer.
- Not accepted is not an error. The deck builds, the slide is a card with the poster and a plain link, and the build prints the warning `E_TRUST_NET_NOT_ACCEPTED`. Accepted prints `E_TRUST_NET_ACCEPTED` with the hosts. An accepted host that no slide uses is `E_TRUST_NET_UNUSED`. `build --json` has `network: { accepted, unused, blocked }`.
- `pnyx serve` serves a finished build, whose policy was fixed when it was built. It reads the `frame-src` of the built page and stops with `E_CLI_SERVE_NET_NOT_ACCEPTED` when it names a host that the owner did not accept in that command. Serving it quietly would widen the page beyond what was decided.
- A site player is a click-to-load facade: the poster, a play button and a plain link. The runtime creates the frame on the click, with `sandbox="allow-scripts allow-same-origin"`, `allow="autoplay; fullscreen; picture-in-picture"` and `referrerpolicy="strict-origin-when-cross-origin"`, only for an origin that the page data lists, and removes it when the slide is left. Before the click there is no request, and pnyx never fetches a thumbnail, so the poster is a file of the deck.
- A demo is a link with `target="_blank" rel="noopener noreferrer"`, so it works without a script and without an accepted host. With `mode: embed` and an accepted host the runtime shows the page above the slides in a frame with `sandbox="allow-scripts allow-same-origin allow-forms"` and `referrerpolicy="no-referrer"`, with a bar of the deck that says Back, and removes the frame on close. The deck page never navigates, so the way back lands on the same slide and step.
- `demoUrl` is the first link that is not https. The rule "https, mailto or relative" is relaxed for this one field and only for the three loopback names, and the check is textual and strict (no user name, no trailing dot, no unicode, no `0.0.0.0`).
- Key `U` opens and closes the demo of the slide on show, on both pages. `Esc` closes it too when the focus is in the deck page. Key `K` plays or pauses the video of the slide on show and loads a site player. A focused video keeps Space and the left and right arrows. The open demo is one more register of the sync state (`demo`, a boolean), so the speaker page shows a chip "Demo open" and can close it. The speaker page opens no frame and no window itself, and its copy of the slides holds posters and labels only, no video file and no frame address.
- Presenter experience: a click on play first checks `navigator.onLine`, then takes the frame away when it has not loaded after `runtime.frameLoadMs` (12 seconds, in `config/defaults.yaml`), and the link stays above the frame. The first player that loads says that the keys now go to the player. On a page opened from disk the facades turn into links at start and the play buttons go. The overlay of a demo has the address and an Open in window link, closes when the slide changes, and a demo flag left in the shared state by an earlier run is closed when the link to the speaker page is up, never shown. `U` on the speaker page opens a window demo from that page, which has the key press as user activation. The video slide's fallback link opens in a new window.
- Desktop programs are a cue (`app`) and never an action. No custom URL scheme is allowed and nothing starts a program.
- The slides of the speaker page render a second time without the live parts, when the deck has a video or demo slide. A deck without them renders once, as before.

## What the browsers do

Measured with Playwright's Chromium, Firefox and WebKit, over http from `127.0.0.1`, with a real YouTube and a real Vimeo id.

- The YouTube player in the sandbox above plays in all three engines, with no error 153. The sandbox flag `allow-presentation` from the research is left out: a player does not need it, and WebKit reports it as an invalid flag.
- A deck opened from `file://` gets error 153 from YouTube in Chromium, and Firefox leaves the frame empty. Vimeo plays from `file://` in Chromium. The runtime therefore refuses every embed on a `file:` page, shows a hint and keeps the link.
- No request leaves the page before the click in any of the three engines (the blob addresses of WebKit are the page's own).
- The demo frame with `referrerpolicy="no-referrer"` sees an empty referrer. Once the presenter clicks into the frame, keys go to the frame, so the Back bar is part of the deck document.
- `window.open` with `noopener` always returns `null`, so a blocked window cannot be told from an opened one. `U` therefore clicks the real link of the slide, and the browser decides about pop-ups.
- A QR code needs an https name with a dot, so `localhost` and bare names get none (`E_SCHEMA_DEMO_QR`). The brand of an mp4 file must be a video brand (isom, iso2, mp41, mp42, avc1, M4V and similar), so an audio or picture container is refused as `E_RENDER_VIDEO_INVALID`.
- Not verified: the `?h=` form with a real unlisted Vimeo video, the behaviour of a window opened from the app window of `pnyx present` on Windows and Linux, and Safari itself (WebKit was Playwright's build).

## Size

The deck bundle grows by about 1.6 kB gzip (facade, overlay, keys and the demo register), so its budget rises from 20.7 kB to 22.5 kB, the smallest step above the measured 22.3 kB. The server transport bundle carries the message validators and grows by 71 bytes, so its budget rises from 2 kB to 2.1 kB. The layouts add about 5 kB of stylesheet to each theme, so the render size report allows a theme stylesheet below 87 KB instead of 81 KB. A separate script that only decks with video or demo slides carry would keep these decks small, but it needs access to the session for the `demo` register and the keys, so it was not built. The owner can reverse the raises by moving the media code into such a script.

## Consequences

- The sentence "generated decks do not contact any host" becomes: a deck contacts no host unless the owner accepted one, and a player is created only after a click. The threat model and the security page say so.
- A local deck may set third-party cookies through an accepted player. `youtube-nocookie.com` reduces the storage before play and does not remove it, and Vimeo's `dnt` keeps essential cookies. The rule of no cookies is a rule of the project website, not of decks.
- No subtitles, no mirrored play state on the speaker page, no program starter and no gallery of more than three pictures yet.
