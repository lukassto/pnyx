<!--
For the one pull request that moves `next` into `main`. Open it with ?template=promote.md.
Merge it with "Merge pull request", never squash or rebase: the feature commits of `next` stay in the
history of `main` and release-please builds the changelog from them.
-->

## Release candidate

<!-- What this batch contains, in a few lines. The commits on `next` are the detail. -->

## Release criteria

- [ ] `pnpm check` and the `gate` check are green on `next`
- [ ] Pack test, e2e on all three platforms and the browser matrix passed
- [ ] Upgrade tests with the previous release passed
- [ ] `contracts/` changes were reviewed, and each break is marked with `!`
- [ ] Docs and the changelog entries read correctly

## Merge

- [ ] I use "Merge pull request"
