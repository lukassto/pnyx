# 0025: Argument parsing with node:util parseArgs and one command table

Status: Accepted

## Context

The CLI has about 25 commands, several of them two words (`export pdf`, `template save`). It needs strict option checking, `--help` for every command, and a reference page that cannot drift. Candidates in 2026: commander, citty, cac, clipanion and Node's own `util.parseArgs`. Commander is the most used and has the richest feature set. citty (UnJS) is small and lazy loads commands, and it is itself a thin layer over `util.parseArgs`. Neither runs fewer lines of our code than a table does, and each adds a runtime dependency for every user and for the MCP package that shares the services.

## Decision

Use `node:util` `parseArgs` with `strict: true` and `allowNegative: true`, and no parser dependency. Commands are rows of one table (`packages/cli/src/messages/commands-a.ts` and `commands-b.ts`): name, summary, arguments, options, examples and the shape of the `--json` data. Three things read the table: the dispatcher builds the `parseArgs` options from it, `--help` is printed from it, and `scripts/generate-docs.mjs` writes `docs/reference/cli.md` from it. A test checks that every row has a handler and the other way round, and `pnpm docs:drift` fails when the page differs from the table.

The command name comes first on the command line (`pnyx export pdf deck.md --range 2-4`). Global flags may appear before it. Unknown options are errors with the command name in the fix hint, never ignored.

Not done: shell completion scripts. A generated completion for four shells doubles the surface that must stay in step with the table. The table has everything a generator needs, so it can be added later without a parser change.

## Consequences

- No dependency, no parser upgrades, and help output is plain text from one function.
- Subcommand groups, option negation and typo suggestions are our code. Negation comes from `parseArgs`, groups from the longest-match lookup in the table, and typo suggestions are not offered.
- Moving to commander or citty later changes only the dispatcher, because services never see the parser.
