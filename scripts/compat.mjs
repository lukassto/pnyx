// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
//
// Compares the contracts of the working tree with a baseline and fails on a breaking change:
// a removed or renamed command, flag, tool, input field, error code, token or export, a new
// required input, a narrowed enum or a removed output field. Additive changes pass.
//   node scripts/compat.mjs                       compare with the committed contracts/
//   node scripts/compat.mjs --baseline v0.3.0     compare with contracts/ of a git tag or ref
//   node scripts/compat.mjs --update              write contracts/ (release PR, after review)
// An intentional break needs a major version, a changelog entry with "!" and a new baseline.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { snapshots } from './contracts-lib.mjs';

const DIR = new URL('../contracts/', import.meta.url).pathname;
const args = process.argv.slice(2);
const current = await snapshots();

if (args.includes('--update')) {
  mkdirSync(DIR, { recursive: true });
  for (const [name, value] of Object.entries(current))
    writeFileSync(`${DIR}${name}`, `${JSON.stringify(value, null, 2)}\n`);
  console.log(`compat: wrote ${Object.keys(current).length} snapshots to contracts/`);
  process.exit(0);
}

const ref = args[args.indexOf('--baseline') + 1];
function baseline(name) {
  if (args.includes('--baseline')) {
    const shown = spawnSync('git', ['show', `${ref}:contracts/${name}`], { encoding: 'utf8' });
    if (shown.status !== 0) throw new Error(`no contracts/${name} at ${ref}`);
    return JSON.parse(shown.stdout);
  }
  return JSON.parse(readFileSync(`${DIR}${name}`, 'utf8'));
}

const problems = [];
const deprecated = [];
const lost = (what, before, after) => {
  for (const k of before) if (!after.includes(k)) problems.push(`removed ${what}: ${k}`);
};

function compareCommands(a, b) {
  for (const [code, value] of Object.entries(a.exitCodes))
    if (b.exitCodes[code] !== value)
      problems.push(`exit code ${code} changed from ${value} to ${b.exitCodes[code]}`);
  lost('global option', Object.keys(a.globalOptions), Object.keys(b.globalOptions));
  for (const [name, cmd] of Object.entries(a.commands)) {
    const now = b.commands[name];
    if (now === undefined) {
      problems.push(`removed command: ${name}`);
      continue;
    }
    for (const [opt, type] of Object.entries(cmd.options)) {
      if (!(opt in now.options)) {
        // A flag that survives as an alias still parses, so it is deprecated and not removed.
        if (opt in (now.aliases ?? {}))
          deprecated.push(`${name} --${opt} is now --${now.aliases[opt]}`);
        else problems.push(`removed flag: ${name} --${opt}`);
      } else if (now.options[opt] !== type) problems.push(`flag type changed: ${name} --${opt}`);
    }
    const before = cmd.args.map((x) => x.name);
    const now_ = now.args;
    lost(
      'argument',
      before,
      now_.map((x) => x.name),
    );
    for (const arg of now_)
      if (arg.required && !cmd.args.some((x) => x.name === arg.name && x.required))
        problems.push(`new required argument: ${name} <${arg.name}>`);
  }
}

function compareTools(a, b) {
  for (const [name, tool] of Object.entries(a)) {
    const now = b[name];
    if (now === undefined) {
      problems.push(`removed tool: ${name}`);
      continue;
    }
    for (const [key, hint] of Object.entries(tool.annotations))
      if (now.annotations[key] !== hint) problems.push(`annotation changed: ${name} ${key}`);
    for (const [field, def] of Object.entries(tool.input.properties)) {
      const next = now.input.properties[field];
      if (next === undefined) problems.push(`removed input field: ${name}.${field}`);
      else if (
        def.enum !== null &&
        (next.enum === null || def.enum.some((v) => !next.enum.includes(v)))
      )
        problems.push(`narrowed enum: ${name}.${field}`);
    }
    for (const field of now.input.required)
      if (!tool.input.required.includes(field))
        problems.push(`new required input: ${name}.${field}`);
    lost(
      'output field',
      tool.output.map((f) => `${name}.${f}`),
      now.output.map((f) => `${name}.${f}`),
    );
  }
}

const base = Object.fromEntries(Object.keys(current).map((name) => [name, baseline(name)]));
compareCommands(base['cli-commands.json'], current['cli-commands.json']);
compareTools(base['mcp-tools.json'], current['mcp-tools.json']);
lost('error code', base['error-codes.json'], current['error-codes.json']);
lost('token', base['tokens.json'], current['tokens.json']);
for (const [entry, keys] of Object.entries(base['exports.json']))
  lost(`export of ${entry}`, keys, current['exports.json'][entry] ?? []);
for (const entry of Object.keys(base['exports.json']))
  if (!(entry in current['exports.json'])) problems.push(`removed entry point: ${entry}`);

if (problems.length > 0) {
  console.error(
    `compat: ${problems.length} breaking change(s) against ${args.includes('--baseline') ? ref : 'contracts/'}:\n- ${problems.join('\n- ')}`,
  );
  console.error(
    'An intentional break needs a major version and a changelog entry with "!". Then run: node scripts/compat.mjs --update',
  );
  process.exit(1);
}
for (const note of deprecated) console.log(`compat: deprecated alias, not removed: ${note}`);
console.log('compat: no breaking change');
