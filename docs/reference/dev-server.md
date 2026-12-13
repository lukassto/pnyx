# Dev server reference

`pnyx dev` and `pnyx serve` run a small HTTP server for the deck folder. This page lists what it serves and which checks every request passes. The reasons are in [design decisions](../explanation/design-decisions.md#runtime-sync-and-presenting). `pnyx dev` builds, serves and rebuilds on change and adds live reload and editing. `pnyx serve` serves a finished build.

## Checks on every request

1. The server listens on `127.0.0.1`. `pnyx serve --lan` listens on all interfaces.
2. The `Host` header must be `localhost`, `127.0.0.1` or `[::1]` with the real port, or a LAN address of this machine with `--lan`. Otherwise the answer is 421.
3. An `Origin` header, when there is one, must name this server. Otherwise the answer is 403. The server sends no CORS headers.
4. Paths below `/__pnyx/` that carry data need the token as `Authorization: Bearer <token>`. A missing or wrong token gives 401. The token is random, compared in constant time and given to you only in the URL fragment of the links that `pnyx dev` and `pnyx serve` print (deck, presenter and clicker) and in the 0600 session file. A browser never sends a fragment to a server, and no HTTP answer contains the token.
5. Request bodies are JSON, at most 65,536 bytes. A body that is not JSON gives 400, another content type 415, a larger body 413.

Both commands take `--accept-network`. The server adds no frame rule of its own: a page frames a host only when its built policy has `frame-src` for it, see [format](format.md#network).

Static files are served from the build folder only. A path that leaves the folder, also through a link, gives 403 or 404. The speaker page `notes.html` is served to this machine only, even with `--lan`.

## Endpoints

| Path | Method | Token | Mode | Purpose |
| --- | --- | --- | --- | --- |
| `/__pnyx/capabilities` | GET | no | both | `{ "edit": "/__pnyx/edit" \| null, "marks": "/__pnyx/marks" \| null, "layouts": "/__pnyx/layouts" \| null }`. All three are `null` in `pnyx serve`. The answer never contains the token. |
| `/__pnyx/events` | GET | yes | both | Server-sent events that relay commands. The token may also be given as `?token=`, because `EventSource` cannot set headers. |
| `/__pnyx/command` | POST | yes | both | One sync message (a JSON object, see [sync protocol](sync-protocol.md)), relayed to every subscriber of `/__pnyx/events`. Answer 204. |
| `/__pnyx/clicker` | GET | no | both | The phone clicker page. It reads the token from its URL fragment. |
| `/__pnyx/clicker-data` | GET | yes | both | Deck id, title, planned duration and for each slide the id, title, build steps, notes text and timing, read from the built page. |
| `/__pnyx/sync.js` | GET | no | both | The server transport script, see below. |
| `/__pnyx/live.js` | GET | no | dev | The live reload script. |
| `/__pnyx/reload` | GET | no | dev | Server-sent events `reload` and `toast` for live reload. |
| `/__pnyx/edit.js` | GET | no | dev | The editing script of the speaker page. |
| `/__pnyx/edit` | GET, POST | yes | dev | Read the notes of a slide, change one field. |
| `/__pnyx/marks` | POST | yes | dev | Save the marks of the presenter page. |
| `/__pnyx/layouts` | GET, POST | yes | dev | List and change the presenter layout files. This machine only. |

A method that an internal path does not serve gives 404 or 405, and an unknown path below `/__pnyx/` gives 404. The endpoints `/__pnyx/dirty` and `/__pnyx/slide` do not exist.

## What the server adds to a page

For every HTML page it serves, the server adds `<script src="/__pnyx/live.js">` (dev only) and `<script src="/__pnyx/sync.js">` before `</body>`, and extends the Content-Security-Policy of the page on the way out: `script-src` gains `'self'` and `connect-src 'none'` becomes `connect-src 'self'`. The files on disk stay as built. The sync script finds the token (the fragment, then the session storage of the tab, which keeps it after the fragment is replaced by the slide id), opens the event stream and hands the transport to the page runtime as a `pnyx:transport` event. A closed stream is reopened with exponential backoff from 500 ms to 15 s with jitter.

The live script reloads the page after a rebuild and shows a toast. While `<html>` carries `data-pnx-dirty` (unsaved text in the speaker page) it does not reload. It shows "Updated from disk" with a Reload button and reloads once the attribute is gone. The speaker page loads `/__pnyx/edit.js` only when it finds the live script, see the [runtime contract](runtime-contract.md#dev-server-contract-editing).

## Editing

All edits go through the core operations, so the schema checks the result and `deck.md` is written in its canonical form. Calls run one after another, so two edits cannot overwrite each other.

`GET /__pnyx/edit?slideId=<id>&field=notes` answers `{ "text": "<notes markdown>", "baseHash": "<hash>" }`.

`POST /__pnyx/edit` takes `{ "slideId", "field", "baseHash", "patch" }` with one of three fields:

| `field` | `patch` | `baseHash` | Answer |
| --- | --- | --- | --- |
| `notes` | `{ "text" }` | hash of the notes the page last saw, or `null` | `200 { "baseHash": "<new hash>" }` |
| `text` | `{ "before", "after" }` | `null` allowed | `200 { "baseHash" }` |
| `new-slide` | `{ "title" }`, the slide is inserted after `slideId` as a `section` | `null` allowed | `200 { "baseHash" }` |

Errors:

- `409 { "error": "stale", "baseHash": "<current>" }` when a notes `baseHash` is not the hash of the current notes. Nothing is written.
- `422` with the list of issues when `before` is not found exactly once in the slide, or the result is not a valid deck. The file stays as it was.
- `404` when the slide id does not exist. `401` for a wrong token. `415`, `413` and `400` for the body checks above and for a body that does not match the shape.

`POST /__pnyx/marks` takes `{ "v": 1, "deck": "<deck id>", "title"?, "marks": [...] }` with at most 500 marks of kind `pin`, `box` or `idea`, and answers `200 { "file": "<deck>.marks.pnyx" }`. The server wraps the payload in the [`.pnyx` container](pnyx-files.md) of kind `marks`. A mark whose `slideId` the deck does not have gives 404.

## Presenter layouts

The speaker page saves its layouts as [`.pnyx` files](pnyx-files.md) of kind `presenter-layout` in two folders:

- `user`: `presenter-layouts/` below the per-user config folder, `$XDG_CONFIG_HOME/pnyx/presenter-layouts/` (`~/.config/pnyx/presenter-layouts/` when it is not set, `%APPDATA%\pnyx\presenter-layouts\` on Windows). Every deck sees these.
- `project`: `presenter-layouts/` next to `deck.md`. Only this deck sees these, and they can be committed with it.

The endpoint reaches these two folders and nothing else: a layout of another project is not readable through it. The watcher ignores `presenter-layouts/`, so saving a layout does not rebuild the deck or reload the speaker page. Besides the token, the endpoint answers only clients on this machine, like the speaker page itself, and it refuses another Host or Origin as every endpoint does.

`GET /__pnyx/layouts` answers `{ "dirs", "items", "invalid" }`. `dirs` names the two folders as shown to the presenter (the home folder as `~`, `user` is `null` without a home folder). `items` holds each readable file as `{ "scope", "file", "layout" }`, `layout` being its payload. `invalid` lists the files that could not be read with the error code, for example `E_FILE_PAYLOAD_INVALID` or `E_FS_TOO_LARGE`. At most 100 files per folder are read, each at most 32 KiB.

`POST /__pnyx/layouts` takes one change. `file` is a plain file name, lower-case letters, digits and dashes and `.pnyx` (`talk.pnyx`), never a path:

| `op` | Body | Does |
| --- | --- | --- |
| `write` | `{ "scope", "file", "layout", "replace"? }` | Checks `layout` against the schema of the kind and writes the file in its canonical form, beside the target and renamed into place. Without `replace: true` an existing file gives `409`. |
| `rename` | `{ "scope", "file", "to" }` | Gives the file another name in its folder. |
| `move` | `{ "scope", "file", "to": "user" \| "project" }` | Moves the file to the other folder under the same name. |
| `delete` | `{ "scope", "file" }` | Removes the file. |

Each answers `200 { "scope", "file" }` with where the file is now. Errors: `400` for a body of another shape (also any name that is not a plain file name), `404 { "error": "not-found" }` for a missing file and `{ "error": "no-folder" }` without a user folder, `409 { "error": "exists" }` when the target name is taken (rename and move never overwrite), `413` for a layout over 32 KiB, `422 { "error": "invalid", "errors": [...] }` when the layout breaks the schema, `401` for a wrong token and `403` for a client on another machine.

## What `pnyx dev` reports and opens

After every build, `dev` reports the findings of the deck checks and, when `@pnyx/lint` and a browser are installed, of the browser lint: the slide id, the code, the message and the fix. Without a terminal that is one line per finding. On a terminal the screen counts them and `l` lists them, see [terminal output](terminal-output.md#what-each-command-prints). `--no-lint` skips the browser lint. The toast of the page shows the count. `--open` opens the speaker page in the default browser (`open` on macOS, `xdg-open` on Linux, `start` on Windows). Only a local http address is ever passed to the opener. `--port` sets the port and an error says when it is taken. `--host` picks `127.0.0.1` or `localhost` for the printed addresses, and the server always listens on the loopback address only.

## The phone clicker

The clicker shows the slide number, the title of the next slide, the notes, the timer and the pace against the plan. The pace is on pace while the timer is inside the planned time of the current slide plus or minus 30 seconds, and otherwise says how far it is behind or ahead. The button below the navigation reads Black, and Show while the audience screen is dark, following the blackout state of the sync. Messages such as the screen-lock hint appear above the notes and go away after 4 seconds.

## The session file

After it starts, the server writes `.pnyx/session.pnyx` as a `.pnyx` file of kind `session` (`pnyx`, `v`, `port`, `token`, `pid`, `lan`), mode 0600, so other tools on this machine (the MCP server) can find the running deck. The generated `.gitignore` of a project ignores `.pnyx/`. The server removes the file when it stops. `pnyx doctor` reports a leftover file (check `serve.session`).
