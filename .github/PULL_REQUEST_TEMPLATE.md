<!--
Open this pull request against `next`, not `main`. It is squash-merged, so the title becomes the commit
and must be a Conventional Commit, for example "feat(core): add the timeline slide type".
Mark a breaking change with "!", for example "feat(cli)!: rename a flag".
-->

## What and why

<!-- What changes, and what problem does it solve? Link the issue: "Closes #123". -->

## How was it tested?

<!-- The command you ran and what you saw. Unit tests first, Playwright only where a real browser is needed. -->

## Checklist

- [ ] The base branch is `next`
- [ ] Tests added or updated
- [ ] Comments still match the code
- [ ] Docs updated in this PR if behaviour changed (`docs/reference/` is the single source for the format, the CLI and the MCP tools)
- [ ] Layer rules respected, no new runtime dependency without an ADR
- [ ] No secrets, and no content from third parties that cannot be published
- [ ] The code is mine or under a permissive licence that I name here
- [ ] A breaking change is marked with `!` in the title and described above
