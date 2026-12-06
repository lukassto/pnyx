// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));
const github = resolve(root, '.github');
const text = (path: string): string => readFileSync(path, 'utf8');
const workflows = readdirSync(resolve(github, 'workflows')).filter((n) => n.endsWith('.yml'));
const rulesets = readdirSync(resolve(github, 'rulesets')).filter((n) => n.endsWith('.json'));

interface Rule {
  type: string;
  parameters?: Record<string, unknown>;
}
interface Ruleset {
  name: string;
  target: string;
  enforcement: string;
  conditions: { ref_name: { include: string[] } };
  rules: Rule[];
  bypass_actors: { actor_id: number; actor_type: string; bypass_mode: string }[];
}
const load = (name: string): Ruleset =>
  JSON.parse(text(resolve(github, 'rulesets', name))) as Ruleset;
const types = (set: Ruleset): string[] => set.rules.map((r) => r.type);
const pullRequest = (set: Ruleset): Record<string, unknown> =>
  set.rules.find((r) => r.type === 'pull_request')?.parameters ?? {};

describe('workflows', () => {
  it.each(workflows)('%s does not use a release token secret', (name) => {
    const source = text(resolve(github, 'workflows', name));
    expect(source).not.toContain('RELEASE_PLEASE_TOKEN');
  });

  it('ci runs on pull requests and pushes for main and next', () => {
    const ci = text(resolve(github, 'workflows', 'ci.yml'));
    expect(ci).toMatch(/pull_request:\n\s+branches: \[main, next\]/);
    expect(ci).toMatch(/push:\n\s+branches: \[main, next\]/);
  });

  it('release and pages run only on main', () => {
    for (const name of ['release.yml', 'pages.yml']) {
      const source = text(resolve(github, 'workflows', name));
      expect(source).toMatch(/push:\n\s+branches: \[main\]/);
      expect(source).not.toContain('next]');
    }
  });
});

describe('rulesets', () => {
  it('has one file per ruleset', () => {
    expect(rulesets.sort()).toEqual(['main.json', 'next.json', 'tags.json']);
  });

  it.each(rulesets)('%s has the required fields', (name) => {
    const set = load(name);
    expect(set.name).toBeTruthy();
    expect(['branch', 'tag']).toContain(set.target);
    expect(set.enforcement).toBe('active');
    expect(set.conditions.ref_name.include.length).toBeGreaterThan(0);
    expect(types(set)).toContain('deletion');
    expect(types(set)).toContain('non_fast_forward');
  });

  it.each(['main.json', 'next.json'])('%s needs a pull request and the gate check', (name) => {
    const set = load(name);
    const checks = set.rules.find((r) => r.type === 'required_status_checks');
    expect(JSON.stringify(checks?.parameters)).toContain('"context":"gate"');
    expect(pullRequest(set)).toHaveProperty('allowed_merge_methods');
  });

  it('main allows merge commits only and does not require linear history', () => {
    const set = load('main.json');
    expect(pullRequest(set).allowed_merge_methods).toEqual(['merge']);
    expect(types(set)).not.toContain('required_linear_history');
    expect(set.bypass_actors.every((a) => a.bypass_mode === 'pull_request')).toBe(true);
  });

  it('next allows squash merge only and lets the admin role bypass always', () => {
    const set = load('next.json');
    expect(pullRequest(set).allowed_merge_methods).toEqual(['squash']);
    expect(set.bypass_actors).toEqual([
      { actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' },
    ]);
  });

  it('tags protect v tags from update and deletion', () => {
    const set = load('tags.json');
    expect(set.target).toBe('tag');
    expect(types(set)).toEqual(expect.arrayContaining(['update', 'deletion']));
    expect(set.conditions.ref_name.include).toContain('refs/tags/v*');
  });
});
