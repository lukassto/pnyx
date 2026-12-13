# Threat model

This page lists what pnyx protects, from whom, and where the limits are. It supports the [design decisions](design-decisions.md#rendering-and-safety) and the [security policy](../../SECURITY.md).

## What is protected?

- The machine of the person who opens a deck in a browser.
- The files on the machine of the person who runs the CLI or the MCP server.
- The presenter's session while `pnyx serve` is running.
- The supply chain of the published packages.

## Who is the attacker?

| Attacker | How they reach pnyx |
| --- | --- |
| Author of a deck, theme or template | A deck or template from someone else, opened or built by you. A deck can frame a phishing page in a video or demo slide, which is why a deck cannot grant itself network access. |
| A prompt injection | Text in a web page, issue or file that makes an agent write or run something. |
| A web page | A page in your browser that talks to `pnyx serve` on localhost. |
| A package or dependency publisher | A compromised dependency or a look-alike package name. |

## What are the trust boundaries?

| Boundary | Rule |
| --- | --- |
| Deck content to HTML | Data only. All text is escaped, Markdown has raw HTML disabled, links are https, mailto or relative, images stay inside the deck folder, the page carries a CSP that allows only the pnyx runtime script and no network request. This is the trust level `strict`, the default. |
| Author HTML, layouts and CSS (`extended`) | Only after the deck says `trust: extended`. HTML and layout output pass an allowlist sanitizer, CSS is scoped to the stage and checked, the CSP does not change. See [trust levels](../how-to/trust-levels.md). |
| Author scripts (`custom`) | Only after the deck says `trust: custom`. Scripts run hashed in the CSP, still with no network, no eval and local files only. The build warns and the level is recorded in the page data. An agent cannot raise the level without `confirmTrust`, which the skill tells it to get from the person. |
| Network (accepted hosts) | Off by default. Only after the owner names a host with `--accept-network`, `PNYX_ACCEPT_NETWORK` or `network.accept`. A project config file next to or above a deck can come from a stranger, so it may accept the presets `youtube` and `vimeo` only, and an exact origin in it is ignored with a warning. The deck, an agent or the MCP tools cannot grant it, a `network` key in a deck is an error, and a deck at the trust level `custom` never gets a frame. The origin that serves the deck is never framed. The list is per host: `youtube`, `vimeo` or one exact origin, with plain http for this computer only and no wildcard. The policy gets a `frame-src` with the accepted hosts that a slide uses and nothing else. The frame is created only after a click, in a sandbox, without a free address: the slide holds a checked id, pnyx builds the address. The embedded site runs in its own origin and sees the IP address of the viewer and the origin of the deck as referrer. See [design decisions](design-decisions.md#network-access-for-video-and-demos). |
| Theme and template to CSS | Validated tokens only. No raw string reaches a style element. |
| Agent to CLI or MCP | Paths are resolved to real paths and confined to the project root or workspace root. A symlink that leaves the root is refused. |
| Browser to `pnyx serve` | Binds to 127.0.0.1 by default, requires a token, checks Origin and Host. `--lan` is an explicit choice. |
| Packages to users | Published with provenance through trusted publishing. Few runtime dependencies, each discussed in the pull request that adds it. |

## What does the pnyx mark protect?

Nothing about the user's security. The mark is a default label. Anyone can switch it off with `watermark: false`, and the output is static HTML that anyone can edit. See [licensing](licensing.md#what-to-expect-from-the-pnyx-mark).

## What does pnyx not protect against?

- The site you accepted. A player or a demo runs the code of that site in a frame of its own: it can track, show what it likes inside its frame and set cookies. `youtube-nocookie.com` reduces the storage before play and does not remove it. A demo on `localhost` is an app on your machine, so accept only ports you started. A look-alike host in an exact origin is the owner's choice, pnyx checks the form of an origin and not who runs it. DNS rebinding is outside pnyx, and loopback entries are exact `host:port` for that reason.
- A deck at the level `custom` that does something harmful with the rights a local script has inside the page: draw over slides, read the slide text, burn CPU. It cannot reach the network or the file system. Read custom scripts before you present.
- A deck that says something false or harmful. Safe rendering limits what a deck can do, not what it says.
- A user who runs `pnyx serve --lan` on a network they do not trust, and shares the token.
- A compromised machine or browser.
- Lint and export drive Chromium through Playwright. A Chromium vulnerability is outside pnyx.

## What does pnyx not send?

pnyx has no telemetry. It makes no network request on its own: the CLI and the MCP server contact no host, and pnyx never fetches a thumbnail or a page at build time. A generated deck contacts no host unless the owner accepted one. With an accepted host, a player or a demo frame is created only after a click, and an offline deck keeps its link cards. The optional `pnyx serve` accepts connections only as described above.
