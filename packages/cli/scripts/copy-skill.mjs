// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Copies the agent skill of the repository (skills/pnyx) into packages/cli/skills/pnyx, so that it
// ships inside the npm package and `pnyx skill install` needs no network. The folder is a build
// output and is git-ignored. Names come from config/defaults.yaml (app.skill).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
const { app } = parse(readFileSync(resolve(repo, 'config/defaults.yaml'), 'utf8'));
const { dirName, packageDir } = app.skill;
const from = resolve(repo, 'skills', dirName);
const to = resolve(here, '..', packageDir, dirName);
if (!existsSync(resolve(from, 'SKILL.md'))) {
  console.error(`copy-skill: ${from} has no SKILL.md`);
  process.exit(1);
}
rmSync(resolve(here, '..', packageDir), { recursive: true, force: true });
mkdirSync(dirname(to), { recursive: true });
cpSync(from, to, { recursive: true });
console.log(`copy-skill: ${from} -> ${to}`);
