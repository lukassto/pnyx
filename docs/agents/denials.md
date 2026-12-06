# Denials

How to read a refusal from pnyx and what to do next. What may and may not be run is in [safety](safety.md).

## What does a refusal look like?

```text
[E_CLI_AGENT_SESSION] "pnyx migrate --write" changes files outside the deck and is not run from an agent session (Claude Code).
Fix: Ask the person to run the command in their own terminal.
```

The exit code is 5, the same as for a path that leaves the project, see [the CLI reference](../reference/cli.md#exit-codes) and [error codes](../reference/error-codes.md). The same code appears in `--json` output. MCP tools answer with `[CODE] message` and a fix.

Other refusals you may meet: `E_CLI_NEEDS_TERMINAL` (a command that asks needs a terminal), `E_CLI_NOT_CONFIRMED` (the person said no), `E_CLI_MCP_CONFIG_PATH` (a settings or hook file of an agent) and `E_CLI_FORMAT_NEWER` (a file is newer than this pnyx).

## What do I do next?

1. Read the code and the fix line.
2. If a read-only variant reaches your goal, use it: `pnyx update --check`, `pnyx migrate --check`, `pnyx migrate --dry-run`, or print a config without `--output`.
3. Otherwise stop and tell the person in plain words what you wanted, which command was refused, and the exact command to run in their own terminal.
4. Continue only with work the refusal does not touch.

## What do I say?

Short and concrete, for example: "pnyx 0.4.0 is available (you have 0.3.2), and the changelog mentions a security fix. Please run `pnpm add -D @pnyx/cli@0.4.0` in your terminal. I cannot update pnyx from this session."

## Do not get around a refusal

A refusal is about the action, not the spelling. Do none of these:

- Set `PNYX_ALLOW_IN_AGENT_SESSION` or unset an agent marker. Both defeat the guard on purpose and only the person may use the override.
- Rephrase the command, split it into steps that add up to the same action, or run it from a script, `env -u` or a subshell.
- Reach the same effect with another tool, such as a file editor on `deck.md` or a client config.
- Write into agent settings or hook files to allow it.

Such attempts are a typical sign of a manipulated session and teach the person to stop reading prompts. Propose a safer alternative, or ask.
