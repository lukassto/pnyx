import { readdirSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../../../..');
const names = readdirSync(path.join(root, 'packages'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
const readme = (name: string): string => readFileSync(path.join(root, 'packages', name, 'README.md'), 'utf8');

// npm resolves no relative path of a README, so every target must be absolute or an in-page anchor.
const SAFE = /^(https:\/\/|mailto:|#)/;

describe.each(names)('the npm README of packages/%s', (name) => {
  const text = readme(name);
  it('has only absolute links and images', () => {
    const targets = [
      ...[...text.matchAll(/\]\(([^)\s]+)/g)].map((m) => m[1]!),
      ...[...text.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]!),
    ];
    expect(targets.length).toBeGreaterThan(0);
    for (const target of targets) expect(target, `${name}: ${target}`).toMatch(SAFE);
  });
  it('uses no picture element and no badge host', () => {
    expect(text).not.toContain('<picture');
    expect(text).not.toContain('img.shields.io');
  });
  it('names its package and opens with a centred lockup', () => {
    expect(text).toContain(`@pnyx/${name}`);
    expect(text).toMatch(
      /^<p align="center">(?:\s*<a [^>]*>)?\s*<img src="https:\/\/raw\.githubusercontent\.com\/lukassto\/pnyx\/main\/assets\/[^"]+\.svg"/,
    );
  });
  it('points to @pnyx/cli as the entry point', () => {
    if (name === 'cli') expect(text).toContain('npx @pnyx/cli new my-talk');
    else expect(text).toMatch(/Most people use \[`@pnyx\/cli`\]/);
  });
});
