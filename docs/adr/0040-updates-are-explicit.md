# 0040: Updates are explicit, never automatic

Status: Accepted

## Context

pnyx is an npm package that agents run and that decides what a deck may contain. A tool that replaces itself or phones home is a supply-chain target, and a tool that runs in an agent session must not change its own version. People still want to learn about fixes, especially security fixes.

## Decision

- There is no background process, no scheduled check, no start-up check, no telemetry and no counter.
- `pnyx update` is advisory and never replaces anything. `--check` asks the npm registry once (the packument of `@pnyx/cli`, its `dist-tags`), with a timeout and a size cap, and sends nothing but the package name in the URL. `--changelog` also fetches `CHANGELOG.md` and shows the sections between the installed and the latest version, with security entries marked by the words `security`, `vulnerab`, `CVE-` and `advisory`. The exit code of `--check` is 0 whether or not a newer version exists, and 1 when the registry cannot be asked.
- The install method is detected from the path of the running script, with no network and no file reads beyond the names of lock files: `/_npx/` or `dlx-` is npx, a plugin folder is the plugin, a `node_modules` below the project is local (the lock file picks pnpm, npm, yarn or bun), a global `node_modules` or pnpm or bun global folder is global. The answer is the exact command to run. A wrong guess changes only the text.
- Knowing about a newer version is opt-in: `pnyx update --check` or `pnyx doctor --update-check`. That is the only registry request pnyx makes on its own account.
- An agent session may run `--check` only, see [0045](0045-agent-session-guard.md).
- Background checks in the style of `update-notifier` are rejected.

## Consequences

- A person can stay on an old version without a nudge. Security fixes are in the changelog, and `doctor --update-check` shows the gap when asked.
- The update code is a small network client with no write path, tested with a fake registry.
- There is no `--apply` for npm installs. The plugin channel prints its own update command.

## Research

Checked on 2026-12-02.

- The npm registry answers `GET https://registry.npmjs.org/<package>` with the packument. Sending `Accept: application/vnd.npm.install-v1+json` returns the abbreviated form. Its `dist-tags` map tag names to versions, and every package has `latest`.
- `update-notifier` checks once its interval has passed (default one day), in a detached child process, stores the result in a configstore file under `~/.config/configstore/` and shows it on the next run. It is skipped in CI and for `NODE_ENV=test` and is opted out with `NO_UPDATE_NOTIFIER` or a flag. A hidden child process, a cache file and a periodic request are the behaviour pnyx avoids, because they look like telemetry and cannot be told apart by the person.
- The path of an npx run contains `_npx` in the npm cache, a local binary sits in `node_modules/.bin` of the project, and a global install sits below the global prefix (`lib/node_modules`). pnyx uses the script path because it needs no process or network call.
