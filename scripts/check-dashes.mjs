// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Fails when a text file contains an em dash or a spaced en dash. Same rule as the docs job in CI.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// LICENSES holds licence texts verbatim, which must not be edited.
const skipDirs = new Set(['node_modules', '.git', 'dist', 'coverage', '.astro', 'LICENSES']);
// Dashes.yml names the characters it forbids, so it cannot pass its own rule.
const skipFiles = new Set(['CHANGELOG.md', 'LICENSE', 'pnpm-lock.yaml', 'Dashes.yml']);
const textExt = /\.(md|txt|yml|yaml|json|ts|js|mjs|css|html|svg|toml)$/;
const emDash = String.fromCharCode(0x2014);
const enDash = String.fromCharCode(0x2013);
const pattern = new RegExp(`${emDash}|\\s${enDash}\\s`);
const hits = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (!skipDirs.has(name)) walk(path);
    } else if (textExt.test(name) && !skipFiles.has(name)) {
      readFileSync(path, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (pattern.test(line)) hits.push(`${path}:${index + 1}`);
        });
    }
  }
}

walk('.');
if (hits.length > 0) {
  console.error(`Em dash or spaced en dash found. Use a colon or a comma.\n${hits.join('\n')}`);
  process.exit(1);
}
