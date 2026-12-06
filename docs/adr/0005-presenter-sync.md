# 0005: Presenter sync through BroadcastChannel with an optional server

Status: Accepted

## Context

The presenter view needs the current slide, the timer and drawings kept in step with the audience view. A required server would break the static-folder and `file://` goals.

## Decision

The deck and the notes page sync through `BroadcastChannel`, with a `localStorage` storage-event fallback and a heartbeat. An optional `pnyx serve` adds server-sent events and POST for a second machine or a phone used as a clicker. It binds to 127.0.0.1 by default, requires a token, checks the Origin and Host headers, and listens on the network only with an explicit `--lan` flag.

## Consequences

- The default path needs no server and works from `file://` where the browser allows it.
- Cross-machine sync needs the serve command and a token, which a QR code can carry.
- Two browsers on one machine share storage and channels only within the same origin, so the presenter page opens from the same folder.
