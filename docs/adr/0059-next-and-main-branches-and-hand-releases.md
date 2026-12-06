# 0059: Two long-lived branches and releases by hand

Status: Accepted

Related: Extends [0008](0008-distribution.md).

## Context

Every change needs review and CI, partial work must be testable together before a release, and release-please needs one commit per feature on the released branch to build the changelog and count commit types. The release pull request opened with the default token starts no workflows, and the project has no long-lived token.

## Decision

- Nobody pushes to `main` or `next`. Every change is a pull request.
- Partial pull requests target `next` and are squash-merged. The PR title is a Conventional Commit and becomes the commit.
- Testing, freeze, rehearsal and upgrade tests happen on `next`. `main` holds the last release.
- When the release criteria are met, one pull request moves `next` into `main` with a rebase merge. `main` gets one commit per feature, which release-please reads.
- release-please runs on every push to `main` with the default `GITHUB_TOKEN` and opens the release pull request. The maintainer closes and reopens it to start the checks, merges it, and approves the `release` environment. The publish job uses npm trusted publishing and no token.
- Rulesets in `.github/rulesets/` hold the branch and tag rules. `scripts/apply-rulesets.mjs` applies them.
- The promotion pull request is exempt from the PR title check, because a rebase merge keeps the feature commits and drops the title.

## Consequences

- Fast, small pull requests, and a release that is a deliberate act.
- Releases need the maintainer at two points: reopening the release pull request and approving the environment.
- A rebase merge gives the promoted commits new SHAs, so `next` and `main` diverge in history after each release. After a release, `next` is reset to `main`, see [how releases work](../how-to/release.md#after-the-release).
- The tag ruleset does not restrict who creates tags, because release-please creates them with the default token.
