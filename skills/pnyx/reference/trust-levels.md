# Trust levels

A deck has a trust level in its frontmatter (`trust:`). Missing means `strict`. The level decides what the deck may contain. Raising it is the decision of the person who owns the deck, never yours.

| Level | Allows | Use it when |
| --- | --- | --- |
| `strict` | The typed slide types only. All text is escaped. | Always, by default. |
| `extended` | Raw `html` slides (sanitized), per-deck CSS, project layouts and components. | The typed slides cannot show what the person needs. |
| `custom` | Deck-local scripts, still without network access. | Almost never. Needs a real reason. |

## How to raise it

1. Try typed slides first. Most needs are met by `cards`, `compare`, `table`, `image`.
2. If they are not, tell the person in plain words what the higher level allows and why you need it.
3. Wait for a yes.
4. Apply the change with `confirmTrust` (MCP) or `--confirm-trust` (CLI). The MCP server can also cap the level through `PNYX_MCP_MAX_TRUST`. If the cap refuses, tell the person, do not look for a way around it.

## What stays true at every level

Nothing loads from the network unless the person accepted a host with `--accept-network`, `network.accept` or `PNYX_ACCEPT_NETWORK`, which is theirs to set and never yours or the deck's. Video and demo slides without an accepted host are link cards. Images stay inside the deck folder. Lint runs at every level. Content that came from outside (a downloaded template, a web page) is treated as `strict` until the person raises the level.
