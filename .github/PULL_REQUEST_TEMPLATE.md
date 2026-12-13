<!--
Open this pull request against `next`, not `main`. It is squash-merged, so the title becomes the
commit and must be a Conventional Commit, for example "feat(core): add the timeline slide type".
Mark a breaking change with "!", for example "feat(cli)!: rename a flag".
Keep every section. Write "None" or "Not applicable" instead of deleting one, so each pull request
reads the same way. Describe the change in plain, generic words.
-->

## Summary

<!-- One or two sentences: what this pull request does. -->

## Why

<!-- The problem or the goal. Link the issue: "Closes #123". -->

## What changed

<!-- The main changes as a short list, grouped by package or area. No file lists. -->

-

## How it was tested

<!-- The commands you ran and what you saw. Unit tests first, Playwright only where a real browser is needed. -->

- [ ] `pnpm check` passes
- [ ] Tests added or updated for the new behaviour, including a test that tries to break a safety rule where one applies
- [ ] Tried by hand: <!-- what you did, or "Not applicable" -->

## Screenshots or output

<!-- For anything visible: a before and an after, or the rendered slide. Otherwise "Not applicable". -->

## Breaking changes and migration

<!-- None, or what breaks and how people move over. A breaking change is also marked with "!" in the title. -->

## Checklist

- [ ] The base branch is `next` and the title is a Conventional Commit
- [ ] Docs are updated in this pull request when behaviour changed (`docs/reference/` is the single source for the format, the CLI and the MCP tools), and generated files are regenerated
- [ ] Comments still match the code
- [ ] Layer rules are respected, and a new runtime dependency was discussed first
- [ ] No secrets, no private or third-party content, and no internal names in code, examples, commits or this text
- [ ] The code is mine or under a licence compatible with MIT, named here if it is not mine
