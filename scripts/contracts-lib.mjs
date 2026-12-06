// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
//
// Builds the contract snapshots from the built packages: what other people depend on and what the
// compatibility policy (docs/reference/compatibility.md) says may not disappear or change shape.
// Run `pnpm build` first. Used by scripts/compat.mjs.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url).pathname;
const load = (pkg, entry = 'index.js') =>
  import(pathToFileURL(`${ROOT}packages/${pkg}/dist/${entry}`).href);
const sorted = (list) => [...new Set(list)].sort();

async function cliCommands() {
  const { COMMAND_TABLE, GLOBAL_OPTIONS, CLI_DEFAULTS } = await load('cli');
  return {
    exitCodes: CLI_DEFAULTS.exit,
    globalOptions: Object.fromEntries(GLOBAL_OPTIONS.map((o) => [o.name, o.type])),
    commands: Object.fromEntries(
      COMMAND_TABLE.map((c) => [
        c.name,
        {
          args: c.args.map((a) => ({ name: a.name, required: a.required === true })),
          options: Object.fromEntries(c.options.map((o) => [o.name, o.type])),
          // Old spellings that still work: a removed name that is listed here is deprecated, not removed.
          aliases: Object.fromEntries(
            c.options.flatMap((o) =>
              [...(o.aliases ?? []), ...(o.deprecated ?? [])].map((a) => [a, o.name]),
            ),
          ),
          json: c.json,
        },
      ]),
    ),
  };
}

async function mcpTools() {
  const { TOOLS } = await load('mcp');
  const zod = createRequire(`${ROOT}packages/mcp/package.json`)('zod');
  const fields = (schema) => {
    const json = zod.toJSONSchema(schema, { io: 'input' });
    return {
      required: [...(json.required ?? [])].sort(),
      properties: Object.fromEntries(
        Object.entries(json.properties ?? {}).map(([k, v]) => [
          k,
          { type: v.type ?? null, enum: v.enum ?? null },
        ]),
      ),
    };
  };
  return Object.fromEntries(
    [...TOOLS]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((t) => [
        t.name,
        {
          annotations: t.annotations,
          input: fields(t.inputSchema),
          output: Object.keys(
            zod.toJSONSchema(t.outputSchema, { io: 'output' }).properties ?? {},
          ).sort(),
        },
      ]),
  );
}

async function errorCodes() {
  const core = await load('core');
  const cli = await load('cli');
  const mcp = await load('mcp');
  return sorted([
    ...(core.ISSUE_CODES ?? []),
    ...(cli.CLI_CODES ?? []),
    ...Object.keys(mcp.MCP_MESSAGES ?? {}),
  ]);
}

async function tokens() {
  const { renderDeck, resolveTheme, BUILTIN_THEMES } = await load('render');
  const { parseDeck } = await load('core');
  const deck = parseDeck('---\ntitle: Tokens\n---\n\n::: title\ntitle: Tokens\n:::\n');
  const found = [];
  for (const name of Object.keys(BUILTIN_THEMES)) {
    const out = renderDeck({
      deck: deck.value.deck,
      theme: resolveTheme(name).value,
      options: { singleFile: true },
    });
    for (const f of out.value.files)
      found.push(
        ...String(f.content)
          .matchAll(/--pnx-[a-z0-9-]+/g)
          .map((m) => m[0]),
      );
  }
  return sorted(found);
}

async function exportsOf() {
  const entries = {
    core: ['index.js'],
    render: ['index.js'],
    runtime: ['index.js'],
    lint: ['index.js'],
    app: ['index.js', 'node.js', 'clients.js', 'testing.js'],
    cli: ['index.js'],
    mcp: ['index.js'],
  };
  const out = {};
  for (const [pkg, files] of Object.entries(entries))
    for (const file of files)
      out[`@pnyx/${pkg}/${file.replace('.js', '')}`] = Object.keys(await load(pkg, file)).sort();
  return out;
}

/** All snapshots by file name. */
export async function snapshots() {
  return {
    'cli-commands.json': await cliCommands(),
    'mcp-tools.json': await mcpTools(),
    'error-codes.json': await errorCodes(),
    'tokens.json': await tokens(),
    'exports.json': await exportsOf(),
  };
}
