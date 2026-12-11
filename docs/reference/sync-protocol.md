# Sync protocol

How the deck page and the speaker page keep slide, timer, pointer and drawings in step. Implemented in `packages/runtime/src/logic`. The reasons are in [design decisions](../explanation/design-decisions.md#runtime-sync-and-presenting).

## Transports

Both are used at once when they can be created.

| Transport | Mechanism | Name |
| --- | --- | --- |
| Broadcast | `BroadcastChannel` | `pnyx:<deckId>` |
| Storage | `localStorage` `storage` event | key `pnyx:<deckId>:state` |

Every message is sent on every transport. Receivers drop a message they already saw (key: sender id and counter) and their own echoes. A transport that throws on creation is skipped, and a send that throws is ignored. With no transport the speaker page shows "cannot sync" and both pages keep working alone.

The speaker page also has `reconnect`, which sends `hello` and a snapshot at once, and a handoff entry (`pnyx:<deckId>:handoff`, an encoded `state` message, 15 seconds) that carries the state across a change between the deck and the speaker file when no other window is open.

### Server transport

`pnyx dev` and `pnyx serve` add a third transport to the pages they serve: server-sent events at `/__pnyx/events` in, POST `/__pnyx/command` with a bearer token out. It is a separate script, `/__pnyx/sync.js`, that hands the transport to the page by a `pnyx:transport` event, so the static bundles carry no network code. It has the name `server`, reconnects with exponential backoff from 500 ms to 15 s with jitter, and carries the same JSON messages as the other transports, which receivers validate in the same way. The phone clicker is a peer that sends `nav`. The endpoints are in the [dev server reference](dev-server.md).

### Browser matrix

Checked with Playwright 1.65 on macOS, two pages in one browser context, both loaded from `file://` (same folder and different folders). Run it yourself with `PNYX_MATRIX=1 pnpm exec playwright test e2e/runtime-matrix.spec.ts`.

| Engine | `BroadcastChannel` on `file://` | `storage` event on `file://` | Page sync | Status |
| --- | --- | --- | --- | --- |
| Chromium | delivered | delivered | works | verified |
| Firefox (origin reported as `null`) | delivered | delivered | works | verified |
| WebKit (Playwright build) | created, not delivered | delivered | works through `storage` | verified |
| Safari on macOS and iOS | unknown | unknown | expected to work through `storage` | unverified |
| Chrome, Edge, Firefox with an unusual profile (strict privacy, `privacy.file_unique_origin`) | unknown | unknown | not tested | unverified |

Notes from the research behind the table:

- The HTML standard gives `file://` documents opaque origins. Chromium and Firefox still deliver `BroadcastChannel` messages between them in the tested versions. A Firefox bug report describes the opposite, fixed by `privacy.file_unique_origin = false`, which is why Firefox is verified only for the tested build.
- WebKit fixed a bug in 15.5 that let channels of different opaque origins talk. Playwright's WebKit build shows that no message crosses between two `file://` pages, so the storage transport is what keeps Safari-like engines in sync.
- `storage` events fire only in other documents of the same origin and only when the value changes, so each message includes a unique counter.
- Two different browsers, two profiles, a private window and a normal window never share either transport.
- A page that opens the other with `window.open` stays in one browsing context group, which both transports need.

## Messages

JSON text, one object per message.

```json
{
  "v": 1,
  "d": "<deckId>",
  "id": "<sender>",
  "n": 12,
  "l": 34,
  "k": "nav",
  "slide": 2,
  "step": 0,
  "tEl": 61000
}
```

`v` is the protocol version, `d` the deck id, `id` the random sender id, `n` the sender's counter, `l` the Lamport value and `k` the kind.

| Kind | Payload | Stored |
| --- | --- | --- |
| `hello` | none | no |
| `beat` | `fp`, a digest of the sender's state | no |
| `nav` | `slide`, `step`, `tEl` (timer milliseconds when entered) | register |
| `blackout` | `mode`: `none`, `black`, `white` | register |
| `demo` | `open`: boolean. Whether the demo of the slide on show is open on the deck page. The deck page opens or closes its overlay from it, the speaker page shows the chip. | register |
| `motion` | `paused`: boolean. Whether the presenter paused the motion of the slides (Shift+P or Pause on either page). The deck page holds its animations and timed steps while it is true or while the talk timer is paused. A page that predates it drops the unknown kind, and a `state` without it means running. | register |
| `timer` | `running`, `baseMs`, `since`. The initial register is not running with `baseMs` 0 (Ready). | register |
| `stroke` | one stroke: `id`, `slide`, `tool`, `color`, `pts`, `l` | set |
| `mark` | one pin or box: `id`, `slide`, `kind`, `x`, `y`, `x2`, `y2`, `n` (number), `text` (up to 280 characters, no control characters), `done`, `ref` (up to 80), `l`. Missing `n`, `text`, `done` and `ref` default to 0, empty and false. Sending the same `id` again with a higher `l` edits the mark. | set, newest `l` wins |
| `del` | `of` (`stroke` or `mark`), `target` id | removal set |
| `clear` | `slide` | per-slide maximum |
| `ptr` | the laser: `on`, `x`, `y`, `slide`, normalised 0 to 1 | no |
| `cur` | the mouse pointer: `on`, `x`, `y`, `slide`, normalised 0 to 1, about 30 a second while the mouse moves, one with `on: false` when it leaves or the tool is switched off | no |
| `draft` | a mark in progress: `on`, `kind` (`pin` or `box`), `slide`, `x`, `y`, `x2`, `y2` in 0 to 1. A pin has equal corners. `on: false` discards it, which is what Esc or a cancelled drag sends. The committed mark follows as a `mark` message. | no |
| `look` | what the audience sees: `look`, an object with one value for every look setting (marks, pointer, laser, pen, highlighter, progress bar and counter). Values come from the table in [presenter settings](presenter-settings.md). `markColor` is a listed name or a typed `#rrggbb`, nothing else passes. Missing fields take their default, unknown fields are ignored, a bad value drops the message. The deck hides marks after the `markFade` time or when the slide changes with `markClear` on, which hides them on the deck page only. Sent when a setting changes and with every heartbeat, so a deck that joins late has it within 2 seconds. | no |
| `live` | a stroke in progress as deltas: `slide`, `tool`, `color`, `at` (index of the first point pair, 0 starts a stroke), `pts` (only the new points, empty ends it) | no |
| `state` | a full snapshot | merged |

Stroke points are a flat list `[x0, y0, x1, y1, ...]` in 0 to 1 slide coordinates, simplified (Ramer-Douglas-Peucker, epsilon 0.0012) and rounded to four decimals before they leave the page.

A receiver appends each `live` delta to a buffer per sender. When `at` does not match the buffer length a message was lost, so the buffer is dropped and the line is not drawn until the committed `stroke` arrives.

### Timer and pacing

Both pages start with the timer register not running and `baseMs` 0, which the page shows as Ready, so loading a page never starts a clock. Whichever page makes the first step forward writes a `timer` message that starts it (and then the `nav` with `tEl` 0). Pause, resume and reset write `timer` too, and reset also writes a `nav` with `tEl` 0. A restore or a link does not start the timer.

`tEl` is the timer position when the position was entered. Pacing is not synced: each speaker page keeps a ledger of the seconds spent per slide from the `nav` messages it sees (the change of `tEl` between two slides) and computes the chip locally. The rule is in [presenter settings](presenter-settings.md#timer-and-pacing): spent against planned time of the slides shown and left behind, slides skipped by a jump counted apart and never as a lead.

### Pointer, drafts and look

The kinds `cur`, `draft` and `look` never enter the state and are never stored. A peer that does not know a kind drops the message, so a kind can be added without a new protocol version and a page that lacks it only misses the arrow, the live box and the look.

```mermaid
sequenceDiagram
  participant S as Speaker page
  participant D as Deck page
  S->>D: look (when a setting changes)
  loop while the mouse moves, about 30 a second
    S->>D: cur (on true, x, y)
  end
  S->>D: cur (on false, when the mouse leaves)
  S->>D: draft (on true, kind, x, y, x2, y2)
  S->>D: draft (on false, Esc or a cancelled drag)
  S->>D: mark (the committed mark)
  loop every 2 seconds
    S->>D: look (with the beat)
  end
```

The diagram shows the speaker page sending `look` when a setting changes, `cur` while the mouse moves, `draft` while a mark is drawn and the committed `mark` afterwards, with `look` repeated on every heartbeat.

The speaker page throttles `cur` and `draft` to one message per 33 milliseconds. The deck page eases the arrow towards the newest sample with `requestAnimationFrame` (a time constant of 60 milliseconds, independent of the frame rate), fades it after the delay of the `pointerFade` look value (2 seconds by default, never for `never`), and hides it at once on `on: false`. A `draft` that is neither updated nor discarded for 4 seconds is dropped by the deck. The deck shows `cur` only when the setting "Show pointer on the deck" is on, and `draft` only when both "Show marks on the deck" and "Show marks while drawing on the deck" are on.

### Validation

Receivers parse text no longer than the state cap, check the version and deck id, validate every field by type and range, and rebuild the message from the known fields, so unknown fields never pass. A message that fails is dropped without an error. Caps:

| Limit | Value |
| --- | --- |
| Message | 65,536 characters |
| State snapshot | 524,288 characters |
| Points per stroke | 600 |
| Strokes per slide | 200 |
| Marks per slide | 40 |
| Slides | 500 |
| Id length | 64 |

Senders refuse to encode a message above its cap.

## Convergence

Each page keeps a Lamport counter. A local write increases it, a receipt raises it to the highest value seen.

- The Lamport value is the monotonic sequence of the protocol. A write with a lower value than the stored one is stale and ignored, and applying the same message twice changes nothing.
- Registers (position, blackout, demo, motion, timer) are last-writer-wins, ordered by Lamport value, then sender id, then content.
- Strokes and marks are grow-only sets keyed by id. Removed ids are a grow-only set. Clearing a slide records the Lamport value, and every stroke at or below it is hidden. Marks ignore it: they leave only through the removal set.
- Merge is commutative, associative and idempotent, so any delivery order converges. Property tests check this.

### Joining and healing

- A page that starts sends `hello`, the sync request. Any peer answers with `state`, a snapshot of slide, step, timer, blackout, demo, motion, strokes and marks.
- Every 2 seconds each page sends `beat` with a digest of its state. A peer that sees another digest sends `state`. Lost messages therefore heal within one interval.
- The connection chip is `synced` while any message from a peer arrived in the last 6 seconds, `waiting` otherwise, and `offline` with no transport.

```mermaid
stateDiagram-v2
  [*] --> offline: no transport
  [*] --> waiting: a transport exists
  waiting --> synced: a peer message arrives
  synced --> waiting: no message for 6 seconds
```

The diagram shows the connection chip: it starts as `offline` without a transport or as `waiting` with one, becomes `synced` when a peer message arrives and falls back to `waiting` after 6 seconds of silence.

## Timing

`tEl` is the timer reading when the position was entered. The speaker page takes the entry time of a slide from the first `tEl` it sees for that slide, so build steps do not restart the slide clock. Resetting the timer also resets `tEl`.
