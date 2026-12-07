# 0062: CI runs once per pull request in two tiers

Status: Accepted

Related: Extends [0059](0059-next-and-main-branches-and-hand-releases.md).

## Context

The same code went through the full suite four times: on the pull request into `next`, on the push to `next` after the squash merge, on the pull request from `next` into `main` and on the push to `main`. On a pull request every job also appeared twice, once from `push` and once from `pull_request`. The suite takes about seven minutes and runs on three operating systems.

## Decision

- **One trigger.** `ci` runs on `pull_request` for `main` and `next`, on a weekly schedule on `main`, and by hand with `workflow_dispatch`. It has no `push` trigger. A dispatch run does not satisfy a required check, so it is for diagnosis.
- **Two tiers.** The `changes` job picks the tier. A pull request into `next` runs the lean tier: `check` on Node 24, the CLI tests on Ubuntu, and e2e with Chromium. A pull request into `main` (the promotion and the release pull request), the schedule and a manual run run the full tier: `check` on Node 22 and 24, the CLI tests on Ubuntu, macOS and Windows, and e2e with the engine matrix in Chromium, Firefox and WebKit. Docs, compat, pack, the audit report and the security workflows run in both tiers.
- **Docs-only pull requests.** In the lean tier a pull request that changes only `docs/` and Markdown files in the root skips e2e, the CLI tests, compat and pack. `check` still runs, because tests read the docs. The full tier never skips.
- **Skips happen inside the workflow.** No workflow that feeds `gate` has a `paths` filter, because a skipped required workflow leaves the check pending forever. The `changes` job decides and the jobs skip with `if`.
- **One required check.** `gate` always reports. It fails unless every job it needs succeeded, and a skipped job counts only when `changes` found a docs-only change.
- **Other workflows.** `secrets` and `zizmor` run on pull requests only. `codeql` and `scorecard` keep a push to `main`: code scanning compares a pull request with the last analysis of the default branch, and the scorecard follows the branch protection after a release. `release` and `pages` stay on push to `main`.
- **Concurrency.** A new push to a pull request cancels the older run. Runs on `main` and the schedule are never cancelled.

## Consequences

- Each state of the code runs once per tier. The code of `next` is checked on its pull request, and the promotion pull request checks the accumulated state on more platforms before it reaches `main`.
- A change that passes the lean tier can still fail the full tier, for example on Windows or Node 22. The failure shows on the promotion pull request, and `main` is not affected.
- A semantic conflict between two pull requests is not caught before the next pull request. The ruleset does not require branches to be up to date, and no push run on `next` looks for it. The promotion pull request is the safety net.
- The build is not shared between jobs. Install and build take about 15 seconds per job with the pnpm store cached, and an artifact upload and download costs about as much.
- Playwright browsers are not cached, as the Playwright documentation advises.

## Why no merge queue

A merge queue runs the checks again on the merged result, which is what the removed push run did. It needs a `merge_group` trigger on every required workflow and adds a wait to every merge. With one maintainer and short-lived pull requests the cost is higher than the risk it removes.
