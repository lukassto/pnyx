# 0015: Dual transports and Lamport last-writer-wins sync

Status: Accepted

Related: Extends [0005](0005-presenter-sync.md).

## Context

The presenter opens `index.html` and `notes.html` from `file://`. Which of `BroadcastChannel` and `localStorage` `storage` events reaches the other page on `file://` depends on the engine. A check with Playwright 1.65 on one machine found both working in Chromium and Firefox, and only `storage` events working in WebKit (see [the sync protocol](../reference/sync-protocol.md)). Messages can also be lost, for example while a page is suspended in the background.

## Decision

Both transports are used at once whenever they can be created, instead of choosing one. Every message carries a sender id and a counter, and the receiver drops duplicates and its own echoes, so redundancy costs nothing. A transport that throws on creation (opaque origin, blocked storage) is skipped. A third transport for `pnyx serve` fits behind the same interface.

State is a set of conflict-free registers and sets, merged with a Lamport clock:

- Slide and build step, blackout and timer are last-writer-wins registers ordered by (lamport, sender id, content).
- Strokes and marks are grow-only sets, removal is a grow-only set of ids, clearing a slide is a per-slide maximum lamport. All merges are commutative, associative and idempotent, which a property test checks.
- The pointer and strokes in progress are ephemeral messages and never stored.

A page that starts sends `hello`, and any peer answers with its full state. Heartbeats every 2 seconds carry a digest of the state. A peer that sees a different digest sends its state, so lost messages heal within one interval. The connection chip shows synced while any message from a peer arrived within three intervals.

Messages are versioned, bound to the deck id, validated field by field, rebuilt without unknown fields, and capped (64 KB per message, 512 KB for a state, 600 points per stroke).

## Consequences

- A reload of one page takes the state of the other page, not its own hash, because the newer register wins.
- Two presenters on two machines need the optional serve transport, since `storage` and `BroadcastChannel` never cross machines.
- Safari was not tested on real hardware. The matrix in the reference marks it unverified.
