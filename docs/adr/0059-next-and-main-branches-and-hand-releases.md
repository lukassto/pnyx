# 0059: Two long-lived branches and releases by hand

Status: Accepted

Related: Extends [0008](0008-distribution.md).

## Context

Every change needs review and CI, partial work must be testable together before a release, and release-please needs one commit per feature on the released branch to build the changelog and count commit types. The release pull request opened with the default token starts no workflows, and the project has no long-lived token.

## Decision

- Nobody pushes to `main` or `next`. Every change is a pull request.
- Partial pull requests target `next` and are squash-merged. The PR title is a Conventional Commit and becomes the commit.
- Testing, freeze, rehearsal and upgrade tests happen on `next`. `main` holds the last release.
- When the release criteria are met, one pull request moves `next` into `main` with a merge commit. The feature commits of `next` stay in the history of `main`, which release-please reads.
- release-please runs on every push to `main` with the default `GITHUB_TOKEN` and opens the release pull request. The maintainer closes and reopens it to start the checks, merges it, and approves the `release` environment. The publish job uses npm trusted publishing and no token.
- Rulesets in `.github/rulesets/` hold the branch and tag rules. `scripts/apply-rulesets.mjs` applies them.
- The promotion pull request is exempt from the PR title check, because a merge commit drops the title.

## Consequences

- Fast, small pull requests, and a release that is a deliberate act.
- Releases need the maintainer at two points: reopening the release pull request and approving the environment.
- - The tag ruleset does not restrict who creates tags, because release-please creates them with the default token.

## Update, 2026-12-06: merge commit and fast-forward instead of rebase

The promotion pull request uses a merge commit, not a rebase merge. A rebase merge gives the commits new SHAs on `main`, so `next` and `main` diverge and promoted commits reappear in the next promotion pull request. With a merge commit the squash commits of `next` are reachable from `main` through the second parent, release-please still counts them, and `next` stays an ancestor of `main`.

After a release, the repository admin moves `next` to `main` with a fast-forward push, without `--force`. The `next` ruleset lets the admin role bypass `always`, because a push to `next` is otherwise blocked. A ruleset cannot limit a bypass to fast-forwards, so that rule is a convention, see [how releases work](../how-to/release.md#after-the-release). The `main` ruleset no longer requires linear history, which forbids merge commits.

## Update, 2026-12-09: weekly release train

The `promote` workflow opens the promotion pull request every Tuesday when `next` is ahead of `main`. It only opens it, so a release stays a deliberate act. A hotfix runs the same workflow by hand after the fix is on `next`.
