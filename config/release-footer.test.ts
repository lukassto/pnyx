// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  appendFooter,
  MARKER,
  previousTag,
  publishedPackages,
  renderFooter,
} from '../scripts/release-footer.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const template = readFileSync(resolve(root, '.github', 'release-footer.md'), 'utf8');
const packages = publishedPackages(resolve(root, 'packages'));
const input = { template, version: '0.3.0', tag: 'v0.3.0', repo: 'owner/name', packages };

describe('previousTag', () => {
  it('picks the highest older version tag and ignores component tags', () => {
    const tags = ['core-v0.2.0', 'v0.2.0', 'v0.10.0', 'v0.3.0', 'v0.9.1', 'v0.11.0'];
    expect(previousTag(tags, 'v0.10.0')).toBe('v0.9.1');
    expect(previousTag(tags, 'v0.3.0')).toBe('v0.2.0');
  });

  it('returns an empty string without an older tag or for a bad tag', () => {
    expect(previousTag(['v0.3.0'], 'v0.3.0')).toBe('');
    expect(previousTag(['v0.1.0'], 'next')).toBe('');
  });
});

describe('renderFooter', () => {
  const footer = renderFooter({ ...input, previousTag: 'v0.2.0' });

  it('starts with the marker and fills every placeholder', () => {
    expect(footer.startsWith(MARKER)).toBe(true);
    expect(footer).not.toMatch(/\{\{|\}\}/);
    expect(footer).toContain('npx @pnyx/cli@0.3.0 new my-talk');
    expect(footer).toContain('npm install --global @pnyx/cli@0.3.0');
  });

  it('links every published package to its npm page at that version', () => {
    expect(packages).toHaveLength(7);
    for (const name of packages) {
      expect(footer).toContain(`https://www.npmjs.com/package/${name}/v/0.3.0`);
    }
  });

  it('links the site, the docs and the full changelog', () => {
    expect(footer).toContain('https://lukassto.github.io/pnyx/)');
    expect(footer).toContain('https://lukassto.github.io/pnyx/docs/)');
    expect(footer).toContain('https://github.com/owner/name/compare/v0.2.0...v0.3.0');
    expect(footer).toContain('provenance');
  });

  it('leaves out the changelog link when there is no previous tag', () => {
    const first = renderFooter({ ...input, previousTag: '' });
    expect(first).not.toContain('compare');
    expect(first).not.toContain('{{');
  });
});

describe('appendFooter', () => {
  const footer = renderFooter({ ...input, previousTag: 'v0.2.0' });
  const notes = '## 0.3.0\n\n### Features\n\n* a thing\n';

  it('appends the footer after the notes', () => {
    const result = appendFooter(notes, footer);
    expect(result.startsWith(notes.trimEnd())).toBe(true);
    expect(result.endsWith(footer)).toBe(true);
  });

  it('does not append twice', () => {
    const once = appendFooter(notes, footer);
    expect(appendFooter(once, footer)).toBe(once);
  });
});
