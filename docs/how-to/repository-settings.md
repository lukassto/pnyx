# Maintainer checklist for repository settings

This page lists the GitHub settings that the workflows and docs assume. The release-related ones are explained in [how releases work](release.md). The branch model is in [ADR 0059](../adr/0059-next-and-main-branches-and-hand-releases.md).

| Area | Setting |
|---|---|
| Default branch | `main`. `next` is the integration branch for pull requests. |
| Merge | Allow squash merge and merge commits, rebase merge off. Default commit message for squash: pull request title. Delete branch on merge off, because the promotion pull request has `next` as its head branch and GitHub would delete `next` after the merge. Auto-merge allowed. The rulesets narrow the methods per branch: squash for `next`, merge commit for `main`. |
| Rulesets | `main`, `next` and `tags`, applied from `.github/rulesets/`, see below. |
| Security | Secret scanning with push protection, Dependabot alerts (Renovate opens the updates), private vulnerability reporting, code scanning through the `codeql` workflow, immutable releases when available. |
| Actions | Default token read-only, SHA pinning required, first-time contributor workflows need approval. "Allow GitHub Actions to create and approve pull requests" on, so release-please can open the release pull request. |
| Pages | Source GitHub Actions. |
| Environments | `release` with a required reviewer and `main` as the only deployment branch. `github-pages` for the website. |
| Variables | `PUBLISH_ENABLED` set to `true` only when publishing is wanted. `PAGES_ENABLED` set to `true` only when the website should be deployed. No secrets are needed, and no npm token. |
| Sponsors | GitHub Sponsors on, with `.github/FUNDING.yml` as the button source. |
| General | Issues and Discussions on, wiki and projects off. |
| Description | Agents write decks as structured data. pnyx renders self-contained HTML decks with a synced speaker-notes page. |
| Topics | presentations, slides, markdown, mcp, agent-skill, typescript, cli, speaker-notes |

## Rulesets

| File | Applies to | Rules |
|---|---|---|
| `.github/rulesets/main.json` | `main` | Pull request required, merge commit only, status check `gate`, conversations resolved, no force push, no deletion. Linear history is not required, because it forbids merge commits. |
| `.github/rulesets/next.json` | `next` | Pull request required, squash merge only, status check `gate`, conversations resolved, no force push, no deletion. The admin role bypasses `always`. |
| `.github/rulesets/tags.json` | tags `v*` and `*-v*` | No update, no deletion. |

On `main` the repository admin role can bypass in `pull_request` mode only: it can merge a pull request despite a failing check, and it cannot push. On `next` the admin role bypasses `always`, so the admin can fast-forward `next` to `main` after a release, see [after the release](release.md#after-the-release). A ruleset cannot limit a bypass to fast-forward pushes, so the admin must never force push. Tag creation is not restricted, because release-please creates them with the default token. The branch rulesets name the `gate` check from GitHub Actions (integration id 15368).

Apply them with the script. It prints the calls and changes nothing without `--apply`. It updates a ruleset that already has the same name:

```sh
node scripts/apply-rulesets.mjs --repo lukassto/pnyx
node scripts/apply-rulesets.mjs --repo lukassto/pnyx --apply
```

It needs the `gh` CLI, signed in with admin rights on the repository. A test checks that the files have the required fields.

## Required check and merge queue

Both branch rulesets require one check, `gate`, from the `ci` workflow. It always reports and aggregates the other jobs, so the jobs themselves are not listed. Do not require "branches up to date" and do not enable a merge queue: `ci` has no `merge_group` trigger and no `push` trigger, see [ADR 0062](../adr/0062-ci-tiers-and-triggers.md). A pull request into `next` runs the lean tier and a pull request into `main` runs the full tier, with the same `gate` check name.

## Environment `release`

Create it in Settings, then Environments. Add yourself as required reviewer and allow only the `main` branch. The npm trusted publisher names this environment, see [how releases work](release.md#4-create-the-release-environment).
