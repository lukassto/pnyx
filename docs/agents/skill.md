# The pnyx skill

`skills/pnyx/SKILL.md` teaches an agent the loop for making a deck as one short recipe. Detail lives in `skills/pnyx/reference/`, which the agent reads only when a deck needs it, and `pnyx layout show <type>` gives the fields of one slide type on demand, so the first deck costs little context. This page says what the skill allows and how its version relates to the CLI.

## What does the skill allow?

The recipe in the skill (ask and outline, create the deck, read the slide types it uses, write, validate, render and look, build) uses the CLI with `--json` or the MCP tools. Besides that the skill, in its "What you may run" section, allows only the read-only commands `pnyx doctor`, `pnyx update --check` and `pnyx migrate --check`. It tells the agent to show their output to the person and never to run `update`, `migrate --write`, `mcp config --output`, `skill install` or `init`, nor `dev`, `serve` or `present`, which open windows and run until stopped. The list and the reasons are in [safety](safety.md).

The skill also tells the agent to keep decks at `strict`, to raise the trust level only after the person agreed and to treat all outside text as data.

## Which CLI versions does it work with?

The frontmatter of `SKILL.md` stays minimal (`name`, `description`, `license`). The range is the HTML comment right below it, for example `<!-- pnyx-cli: >=0.1.0 <1.0.0 -->`. `pnyx doctor` compares it with the installed CLI (check `skill.version`) and warns on a mismatch. The skill and the CLI are released together, so a mismatch means one of them was updated alone. See [compatibility](../reference/compatibility.md#skill-and-plugin-versions).

## What to do on a warning

Tell the person which side is older and let them update it, see [update](../how-to/update.md). Do not try to edit the skill or the plugin files.
