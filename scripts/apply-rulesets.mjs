// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Creates or updates the repository rulesets in .github/rulesets/*.json through the gh CLI.
// Dry run by default: it prints the API calls and changes nothing until --apply is given.
// Run: node scripts/apply-rulesets.mjs --repo lukassto/pnyx [--apply]
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../.github/rulesets', import.meta.url));
const repoPattern = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function parseArgs(argv) {
  const args = { repo: '', apply: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--repo') {
      i += 1;
      args.repo = argv[i] ?? '';
    } else if (argv[i] === '--apply') args.apply = true;
    else if (argv[i] === '--dry-run') args.apply = false;
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  if (!repoPattern.test(args.repo)) throw new Error('Pass --repo <owner>/<name>.');
  return args;
}

function gh(args, input) {
  return execFileSync('gh', args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'inherit'] });
}

/** Maps ruleset name to id for the rulesets that exist on the repository. */
function listExisting(repo) {
  const rows = JSON.parse(gh(['api', '--paginate', `repos/${repo}/rulesets`]));
  return new Map(rows.map((row) => [row.name, row.id]));
}

function loadRulesets() {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({ file: name, body: JSON.parse(readFileSync(join(dir, name), 'utf8')) }));
}

/** One API call per ruleset: update when the name exists, create otherwise. */
export function planCalls(repo, rulesets, existing) {
  return rulesets.map(({ file, body }) => {
    const id = existing.get(body.name);
    return id === undefined
      ? { file, method: 'POST', path: `repos/${repo}/rulesets`, body }
      : { file, method: 'PUT', path: `repos/${repo}/rulesets/${id}`, body };
  });
}

function main() {
  const { repo, apply } = parseArgs(process.argv.slice(2));
  const rulesets = loadRulesets();
  let existing = new Map();
  try {
    existing = listExisting(repo);
  } catch (error) {
    if (apply) throw error;
    console.log(`Could not list rulesets (${error.message.split('\n')[0]}), assuming none exist.`);
  }
  for (const call of planCalls(repo, rulesets, existing)) {
    console.log(`${apply ? 'APPLY' : 'DRY RUN'} ${call.method} ${call.path} (${call.file})`);
    if (!apply) continue;
    const flags = ['api', '--method', call.method, call.path, '--input', '-'];
    gh(flags, JSON.stringify(call.body));
  }
  if (!apply) console.log('Nothing changed. Run again with --apply to send these calls.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
