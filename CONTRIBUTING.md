# Contributing

Thanks for helping. pnyx turns agent-written data into decks that people present, so small, well-tested changes are preferred.

## Setup

This is the setup for working on pnyx itself. To only run it, see [install](docs/how-to/install.md#run-from-a-clone).

```sh
node --version        # 22.14 or newer
corepack enable       # picks the pnpm version from package.json
pnpm install
pnpm check
uvx pre-commit install --hook-type pre-commit --hook-type commit-msg   # or: prek install
```

## Branches and pull requests

1. Fork the repository, or create a branch if you have write access. Name the branch after the change.
2. Open the pull request against `next`, not `main`. Nobody pushes to `main` or `next` directly.
3. Give the pull request a [Conventional Commit](https://www.conventionalcommits.org/) title: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`, for example `feat(core): add the timeline slide type`. Mark breaking changes with `!`.
4. Fill in every section of the pull request template: summary, why, what changed, how it was tested, screenshots or output, breaking changes and the checklist. Write "None" instead of deleting a section, so every pull request reads the same way.
5. The pull request is squash-merged, so the title becomes the commit message. The `pr-title` check verifies it, and commitlint checks local commits.
6. The maintainer moves `next` into `main` with a merge commit, cuts releases and fast-forwards `next` afterwards. See [how releases work](docs/how-to/release.md).

CI runs on every pull request into `next` and `main`: the `pnpm check` steps, the CLI tests, the browser tests, the contract and pack tests, the docs checks, CodeQL, gitleaks and the dependency review. A pull request into `next` runs a lean tier (Node 24, CLI tests on Ubuntu, browser tests in Chromium), and a pull request into `main` runs the full tier (Node 22 and 24, CLI tests on Ubuntu, macOS and Windows, browser tests in three engines). The `gate` check collects the required ones.

## Licence

pnyx is open source under the MIT License, and contributions come under the same licence. There is no CLA and no sign-off line. Contributions on behalf of an employer need the employer's permission: ask first.

## Checks

Run one script while you work and `pnpm check` before you push:

```sh
pnpm test            # unit tests, with coverage
pnpm docs:check      # no em dashes or spaced en dashes
pnpm docs:links      # relative links and anchors resolve
pnpm docs:drift      # generated reference pages match the code
pnpm config:check    # generated config modules match config/*.yaml
pnpm colours:check   # no literal colour in a stylesheet outside the token files
pnpm check           # everything CI runs for one Node version
```

`pnpm check` runs what CI runs for one Node version: build, the contract compat check, lint, the config check, the colour check, format, typecheck, unit tests, package checks, size budgets, knip, the dash check and the docs drift check. CI adds a Node matrix, the browser tests, a `pnpm audit` that only reports on pull requests (the daily run blocks and opens an issue), spelling, links and the prose rules.

## Rules

- New behaviour comes with tests. Pure logic goes into `packages/core` and gets unit tests without a DOM.
- Keep `docs/reference/` in step with the code. It is the single source for the format, the CLI and the MCP tools.
- Respect the layers: `core` imports nothing of ours, `render` imports `core`, `app` imports `core` and `render`, `cli` and `mcp` import `app`, and nothing imports `cli`.
- No new runtime dependencies without a discussion in the pull request first. Open an issue first if you think one is needed.
- Comments are code: keep them true and explain why, not what. The size limits, comment rules and the no-hardcoded-values rule that `pnpm lint` enforces are in [Code standards](AGENTS.md#code-standards).
- Docs are English, use sentence-case headings, no em dashes and no spaced en dashes, and describe what the code does now, with no status or history words. One fact lives in one page, and other pages link to it.
- Example decks use neutral content written for this repository.
- New source files carry the SPDX header (`node scripts/spdx.mjs --write <dir>`), and the dependency licences must stay permissive, see [licensing](docs/explanation/licensing.md).
- Do not copy code from projects under copyleft, source-available or unknown licences. See the clean-room rule in [licensing](docs/explanation/licensing.md#clean-room-rule).

## Security issues

Do not open a public issue for vulnerabilities. See [SECURITY.md](SECURITY.md).
