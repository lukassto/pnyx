# Guarantees by setup

What pnyx promises depends on the trust level of the deck and on how it is run. This page says, for each combination, what holds and what does not. The model behind it is in the [threat model](../explanation/threat-model.md), the gaps are in [what we do not stop](../explanation/what-we-do-not-stop.md).

## Levels of a promise

- **Holds**: a property of the code that a test proves for every input it sees.
- **Limited**: holds for the cases the code and its tests cover, or depends on a setting you control. The cell names the limit.
- **Not covered**: pnyx does not protect this in that setup.

## Trust levels

The level is set per deck, see [trust levels](../how-to/trust-levels.md).

| Property | `strict` | `extended` | `custom` |
| --- | --- | --- | --- |
| Text is escaped, Markdown has no raw HTML | Holds | Holds | Holds |
| Links are https, mailto or relative, images stay in the deck folder | Holds | Holds | Holds |
| The page CSP forbids network requests (`connect-src 'none'`) | Holds | Holds | Holds, for the built file |
| A page frames a host only when the owner accepted it and a slide uses it (`frame-src`) | Holds: a deck cannot grant it, see [embed video and live demos](../how-to/embed-video-and-demos.md#how-do-i-allow-a-host) | same | Holds: a `custom` deck never gets a frame (`E_TRUST_NET_CUSTOM_REFUSED`) |
| No author HTML, CSS or script in the page | Holds | Not covered: sanitized HTML and scoped CSS are allowed | Not covered: local scripts run |
| Author HTML passes the allowlist | Not applicable | Limited: an allowlist gap is a bug, see [trust levels](../how-to/trust-levels.md) | Limited: scripts are not sanitized |
| Author code cannot reach the network or the file system | Holds | Holds | Limited: the CSP stops requests, a script can still draw over slides, read the slide text or use CPU |
| An agent cannot raise the level alone | Limited: through MCP it needs `confirmTrust` and stays under `PNYX_MCP_MAX_TRUST` | same | same |
| A deck cannot build above the owner's free mode setting | Holds: with `--trust`, `PNYX_TRUST` or `trust.default` set, a higher `trust` field is capped (`E_TRUST_CAPPED`), and a project file cannot grant `custom` | same | same |
| Author CSS does not break the layout of the pnyx mark | Holds | Limited: validators keep author CSS away from `pnx-` markers, see [licensing](../explanation/licensing.md) | Not covered: a script can edit the DOM |

## Setups

| Property | Static output (`file://`, hosting) | `pnyx dev` | `pnyx serve` | `pnyx serve --lan` | MCP server | Agent session refusal |
| --- | --- | --- | --- | --- | --- | --- |
| No telemetry, no request of its own | Holds | Holds | Holds | Holds | Holds | Holds |
| Pages need no server and no network | Holds | Not applicable | Not applicable | Not applicable | Not applicable | Not applicable |
| Reachable only from this machine | Not applicable | Holds: binds to `127.0.0.1` | Holds: binds to `127.0.0.1` | Not covered: anyone on the network can load the deck | stdio only | Not applicable |
| Host and Origin checked, no CORS headers | Not applicable | Holds | Holds | Holds, with the LAN addresses of this machine | Not applicable | Not applicable |
| Token for events, commands, edits and marks | Not applicable | Holds | Holds | Holds | Not applicable | Not applicable |
| Speaker page `notes.html` served to this machine only | Not applicable | Holds | Holds | Holds | Not applicable | Not applicable |
| The token stays on this machine | Not applicable | Holds: no HTTP answer contains it, it travels in the URL fragment of the printed links | same | Limited: a phone gets it from the link in the terminal, whoever has the link has the token | Not applicable | Not applicable |
| Edits cannot write outside `deck.md` and the marks file | Not applicable | Holds: edits go through core operations on one file | Not applicable: no edit endpoints | Not applicable | Not applicable | Not applicable |
| Paths confined to the project or workspace root, links that leave are refused | Not applicable | Holds | Holds | Holds | Holds | Not applicable |
| Level capped by `PNYX_MCP_MAX_TRUST` | Not applicable | Not applicable | Not applicable | Not applicable | Holds, default `strict` | Not applicable |
| `update`, `migrate --write`, `mcp config --output`, `skill install`, `init` refused | Not applicable | Not applicable | Not applicable | Not applicable | Not applicable | Limited: environment markers, a process can unset them, see [agent safety](../agents/safety.md) |
| Edits an agent's MCP config only with `init --write` or a yes to the shown diff, and only the pnyx entry | Not applicable | Not applicable | Not applicable | Not applicable | Not applicable | Holds: the diff comes first, a backup copy stays beside the file, a file that does not parse is refused. `mcp config --output` still refuses settings and hook files |

## What no setup covers

- A compromised machine, browser or Chromium.
- A deck that says something false.
- Removing the pnyx mark from a copy of the source or the output, see [licensing](../explanation/licensing.md#what-to-expect-from-the-pnyx-mark).
- The dev server on a machine where another local user can reach the loopback port. The token is the only protection there, and `.pnyx/session.pnyx` has mode 0600.
