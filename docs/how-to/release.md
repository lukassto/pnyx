# How releases work and how to set them up

This page explains the release flow, why it uses release-please, and the one-time manual steps that cannot live in the repository: the npm packages, the trusted publishers, the `release` environment and the repository settings.

## When do releases happen?

There is a weekly release train. Every Tuesday at 07:00 UTC the `promote` workflow opens the pull request that moves `next` into `main`, when `next` has commits that `main` lacks and no such pull request is open. It only opens the pull request, with the title `chore: promote next into main`, the list of commits and the release criteria as a checklist. Nothing is merged or published without the maintainer: the maintainer starts the checks, merges and approves the `release` environment.

A hotfix does not wait for Tuesday. Merge the `fix:` pull request into `next`, then run the `promote` workflow from the Actions tab (Run workflow) and continue as in the flow below. If nothing should ship this week, close the promotion pull request. The next Tuesday opens a new one.

## What is the flow?

The reasons are in [design decisions](../explanation/design-decisions.md#branches-releases-and-ci). Nobody pushes to `main` or `next`.

1. Every change is a pull request into `next`, squash-merged. The PR title is a [Conventional Commit](https://www.conventionalcommits.org/) and becomes the commit. The `pr-title` workflow checks it.
2. Testing, freeze, rehearsal and upgrade tests happen on `next`. `main` holds the last release.
3. Every Tuesday, or on request, one pull request moves `next` into `main`, see [promote next to main](#promote-next-to-main).
4. On every push to `main`, `release.yml` runs release-please with the default token. It opens or updates one release pull request, titled `chore: release v<version>`, that bumps every package under `packages/` to the same version and writes the root `CHANGELOG.md`.
5. You start the checks of the release pull request, merge it, and approve the `release` environment. The merge creates one tag and one GitHub release for the whole version, for example `v0.3.0`, and the `release` job appends the standard footer to its notes, see [the release page](#what-the-release-page-contains).
6. The `publish` job runs only when the repository variable `PUBLISH_ENABLED` is `true`. After approval it installs Chromium, runs `pnpm check` and publishes every package under `packages/` with provenance. Without the variable the job is skipped, which is the state of a sandbox repository.

The packages `@pnyx/core`, `@pnyx/runtime`, `@pnyx/render`, `@pnyx/lint`, `@pnyx/app`, `@pnyx/cli` and `@pnyx/mcp` always share one version. release-please treats the repository as one root package and bumps the `version` of every `packages/*/package.json` through an `extra-files` glob, so an unchanged package is bumped too. The site and the e2e tests are private and are never published. Before 1.0, `feat` bumps the minor version and `fix` the patch (`bump-minor-pre-major`). A `!` or a `BREAKING CHANGE` footer marks a breaking change.

## Promote next to main

1. Rehearse on `next`: `pnpm check`, `pnpm pack:test` and `pnpm e2e` pass, the `gate` check is green on the last pull request, and an upgrade from the previous release works, see [update pnyx](update.md).
2. Use the pull request that the `promote` workflow opened. To open one by hand, create a pull request from `next` into `main` with `?template=promote.md` appended to the compare URL, which loads the promotion template. The `pr-title` check skips a pull request from `next` into `main` because its title never becomes a commit.
3. Start the checks, see [start the checks of a bot pull request](#start-the-checks-of-a-bot-pull-request), and wait for `gate`. This pull request runs the full tier: Node 22 and 24, the CLI tests on Ubuntu, macOS and Windows, and e2e in three browser engines. A failure that the lean tier on `next` did not show is fixed with a pull request into `next` first.
4. Merge it with Merge pull request, never Squash or Rebase. The squash commits of `next` stay in the history of `main` through the second parent of the merge commit, and release-please builds the changelog and counts the commit types from them. A rebase merge would give them new SHAs, so `next` and `main` would diverge.

## Anchor of the single release line

No tag has to be created by hand. release-please looks for the last release by a tag of the new pattern, `v0.2.0`, which does not exist because releases up to 0.2.0 used one tag per package. The config therefore sets `bootstrap-sha` to the commit tagged `core-v0.2.0`, the merge commit of the 0.2.0 release pull request. For the first release only, release-please then reads the commits after that commit, so the first release pull request lists only changes after 0.2.0 (see the [release-please manifest documentation](https://github.com/googleapis/release-please/blob/main/docs/manifest-releaser.md)).

`bootstrap-sha` applies only while no previous release is found, so after `v0.3.0` exists it has no effect and the second release does not need it. It can stay or be removed in a later cleanup pull request. Do not use `last-release-sha` instead: it applies to every release and would keep listing commits back to the anchor.

Two details of the first release: the compare link that release-please writes at the top of the notes points to `v0.2.0...`, which does not exist, so use the `Full changelog` link of the footer, which falls back to the anchor commit when there is no previous `v` tag. Check the first release pull request before you merge it: it must bump all seven packages and list only commits after 0.2.0.

## Start the checks of a bot pull request

The promotion pull request and the release pull request are opened with the default token. The workflow runs of a pull request that `github-actions[bot]` opens or updates wait in the state `action_required` until someone with write access starts them, so the required `gate` check stays pending. Both target `main`, so they run the full tier. Start the checks in one of two ways:

1. Update the branch with `gh pr update-branch <number>` (or the Update branch button). The new head commit comes from you, so the checks start without an approval.
2. Or approve the waiting runs. Repeat for each run in the state `action_required`:

   ```sh
   gh api -X POST repos/lukassto/pnyx/actions/runs/<run-id>/approve
   ```

## Cut the release

release-please opens the release pull request on every push to `main`, and updates it while `main` moves. Start its checks as above, then:

1. When `gate` is green, merge the pull request with Merge pull request, the only method `main` allows. release-please creates the tags and the GitHub releases.
2. Open the `publish` job in the Actions tab and approve the `release` environment.
3. Wait for the job to report success. The versions then appear in the npm registry within a few minutes, one package after another, so check `npm view @pnyx/core version` for each package before you announce the release.

The release is one GitHub release with the tag `vX.Y.Z`, for example `v0.3.0`. The packages depend on each other with `workspace:*`, which `pnpm publish` replaces with the exact version of the same release.

### What the release page contains

release-please writes the notes: the changes grouped by type (features, bug fixes, performance, documentation) and the link to the compare view. After the release exists, the `release` job runs `scripts/release-footer.mjs` and appends the footer from `.github/release-footer.md` with `gh release edit`:

- an install block with `npx @pnyx/cli@<version> new my-talk` and `npm install --global @pnyx/cli@<version>`,
- a table that links each of the seven packages to its npm page at that version,
- links to the live site and the documentation, the full changelog compare link from the previous `v` tag, and a note that the packages carry npm provenance.

The footer starts with the marker `<!-- pnyx-release-footer -->`, and the script leaves notes that already contain it unchanged, so a re-run adds it once. If the step failed, add the footer by hand from a clone of `main`:

```sh
tag=v0.3.0
gh release view "$tag" --json body --jq .body > notes.md
node scripts/release-footer.mjs --tag "$tag" --repo lukassto/pnyx --tags "$(git tag --list 'v*')" < notes.md > notes-with-footer.md
gh release edit "$tag" --notes-file notes-with-footer.md
```

### Old tags and changelogs

Releases up to 0.2.0 had one tag per package, such as `core-v0.2.0`, and one `CHANGELOG.md` per package. Those tags and files stay as the history of the old setup, and the `tags` ruleset still protects `v*` and `*-v*`. The package changelogs are no longer updated. From the next release on, the root `CHANGELOG.md` and the `v` tags are the record.

If the footer step failed, see [what the release page contains](#what-the-release-page-contains). If the `publish` job never starts, for example because it stays queued without an approval request, cancel the run and start `release` by hand on `main` from the Actions tab (Run workflow). That run skips release-please and publishes the versions that are not on npm yet, after the same approval of the `release` environment.

## After the release

The release commit exists only on `main`. Move `next` to `main` so the next promotion contains only new work. After a merge commit promotion `next` is an ancestor of `main`, so this is a fast-forward and needs no force push:

```sh
git fetch origin
git merge-base --is-ancestor origin/next origin/main && git push origin origin/main:next
```

The first command fails quietly when `next` is not an ancestor of `main`, and then the push does not run. The `next` ruleset lets the admin role bypass `always`, so the push passes without a pull request. A ruleset cannot restrict a bypass to fast-forwards: the `non_fast_forward` rule still blocks everyone else, but the admin could force push. Never add `--force` or `--force-with-lease`.

If `next` has moved on since the promotion, a pull request was merged into it, so it is not an ancestor of `main` and the push is not a fast-forward. Do not force. Open a pull request from `main` into `next` and merge it with a merge commit, which the admin can do through the bypass although `next` allows only squash. Squash would not make `main` an ancestor of `next`. It brings the release commit into `next`, and the next promotion then lists only new commits. Pull requests into `next` that are still open need no rebase after a fast-forward unless they conflict.

## Proving where a release came from

These steps give identification and evidence. They do not prevent copying, see [licensing](../explanation/licensing.md#identification).

1. **Sign the tag.** Use SSH-signed tags (`git config gpg.format ssh`, then `git tag -s`) or Sigstore gitsign. Publish the public key or identity in the repository settings.
2. **Publish with provenance.** The publish job already does. Users can run `npm audit signatures`.
3. **Software Heritage.** Ask Software Heritage to archive the repository (the "save code now" form) and write the SWHID of the release in the release notes.
4. **Optional: OpenTimestamps.** Stamp the signed tag with `ots stamp` and keep the `.ots` file as a release asset.
5. **Licence text pin.** `LICENSE.pin.json` and its test must stay green. A changed licence text fails the build.

## Why release-please and not semantic-release?

- **A review step.** release-please puts the versions and the changelog into a pull request first. A human sees what will be published and can edit the changelog. semantic-release publishes on every qualifying push.
- **Manifest mode.** The manifest records the last released version in a file, so the state is visible in git.
- **Less to maintain around it.** The release PR approach fits the squash-merge and Conventional Commit rules the project uses anyway, and it needs no plugin chain.

## One-time setup

### 1. Check the package names

```sh
npm view pnyx
npm view @pnyx/core
```

A 404 means the name is free. npm can still reject a name that is too similar to an existing one, so try `npm publish --dry-run` early. The `@pnyx` scope must belong to you.

### 2. Create the packages on npm

A trusted publisher is configured per package. If npm does not let you configure one before the package exists, publish a placeholder once by hand for each package (for example `0.0.1`, with your 2FA), because release-please starts at `0.1.0`. A manual publish carries no provenance, which is fine for the placeholder.

### 3. Configure the trusted publisher

Do this once for every published package. On npmjs.com open the package, then Settings, then Trusted Publisher, and enter:

| Field | Value |
| --- | --- |
| Provider | GitHub Actions |
| Owner | `lukassto` |
| Repository | `pnyx` |
| Workflow filename | `release.yml`, exactly, with the extension |
| Environment | `release` |

npm does not validate the entry when you save it, so a typo only shows up as an authentication error (`ENEEDAUTH`) at publish time. All fields are case-sensitive. The `npm trust` command sets the same configuration from the terminal, see the [npm documentation](https://docs.npmjs.com/trusted-publishers). npm 12 needs a permission flag, so this loop configures all seven packages:

```sh
for n in core runtime render lint cli mcp app; do
  npm trust github "@pnyx/$n" --file release.yml --repo lukassto/pnyx --env release --allow-publish -y
done
```

`--allow-publish` lets the workflow publish directly. `--allow-stage-publish` lets it stage a publish instead, see below. Check each package with `npm trust list @pnyx/<name>`.

Also:

- `repository.url` in every published `package.json` must match the GitHub repository exactly, `git+https://github.com/lukassto/pnyx.git`.
- Trusted publishing needs GitHub-hosted runners, npm 11.5.1 or newer and Node 22.14 or newer. The publish job uses Node 24 and checks the npm version. `npm stage` needs npm 11.15 or newer, and npm 12 is recommended.
- Staged publishing holds a publish from CI until you approve it with `npm stage approve <stage-id>` or on npmjs.com. It applies only to packages whose trust entry allows staging.
- In the package settings, set publishing access to require two-factor authentication and disallow tokens.

### 4. Create the `release` environment

In Settings, then Environments, create `release`. Add yourself as a required reviewer and limit deployment branches to `main`. The publish job is the only job that can reach the npm trust relationship, and it pauses here until you approve.

### 5. Enable publishing

Set the repository variable `PUBLISH_ENABLED` to `true` in Settings, then Secrets and variables, then Actions. Remove it to switch publishing off again.

### 6. Set the repository settings

Follow the [maintainer checklist](repository-settings.md).

## What if a release fails?

- `ENEEDAUTH` at publish: the workflow file name, owner, repository or environment on npm does not match. Fix the entry on npm and re-run the job.
- The release pull request shows runs in the state `action_required` or no checks: that is expected, because the bot opened it. Start them as described in [start the checks of a bot pull request](#start-the-checks-of-a-bot-pull-request).
- release-please cannot open the pull request: enable "Allow GitHub Actions to create and approve pull requests" in Settings, then Actions, then General.
- The publish job finished but the version is not on npm yet: the package may hold the publish for approval. Approve it with `npm stage approve <stage-id>` or on npmjs.com.
- The tag exists but nothing is on npm: re-run the `publish` job from the Actions tab. Do not delete the tag.

## How do I roll back a release?

- Do not delete the tag or the GitHub release. The tag ruleset blocks it.
- A bad version on npm cannot be replaced. Fix forward: merge a `fix` into `next`, promote and release the next patch version. Run `npm deprecate "@pnyx/<name>@<version>" "<reason>"` for each package of the bad version, and `npm unpublish` only inside the window npm allows.
- Users go back to an older version as described in [roll back](roll-back.md).
