import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIFF_EXAMPLE, LOOK_COMMANDS, PROMPTS, WAYS } from '../src/data/edit-ways.ts';
import { DOC_PAGES } from '../src/config/docs-map.ts';
import { parsePrompts, pieces } from '../src/lib/prompt-gallery.ts';

describe('prompt gallery', () => {
  it('reads ten prompts from the how-to page', () => {
    expect(PROMPTS).toHaveLength(10);
    expect(PROMPTS.every((p) => p.title && p.prompt.length > 20 && p.leadsTo.length > 5)).toBe(true);
  });
  it('tags every prompt with at least one tool or command in code', () => {
    expect(PROMPTS.every((p) => /`[^`]+`/.test(p.leadsTo))).toBe(true);
  });
  it('skips blocks that lack a prompt or a tag', () => {
    expect(parsePrompts('## A\n\ntext\n\n## B\n\n```text\nhi\n```\n\nLeads to: `deck_apply`.\n')).toEqual([{ title: 'B', prompt: 'hi', leadsTo: '`deck_apply`.' }]);
  });
  it('splits a tag into text and code without HTML', () => {
    expect(pieces('Use `a` or [b](c.md).')).toEqual([{ code: false, text: 'Use ' }, { code: true, text: 'a' }, { code: false, text: ' or b.' }]);
  });
});

describe('edit page data', () => {
  it('has three ways and a six line diff', () => {
    expect(WAYS).toHaveLength(3);
    expect(DIFF_EXAMPLE.split('\n')).toHaveLength(6);
  });
  it('only shows commands the CLI reference lists', () => {
    const cli = readFileSync(resolve(import.meta.dirname, '..', '..', 'docs', 'reference', 'cli.md'), 'utf8');
    for (const line of LOOK_COMMANDS.split('\n')) {
      const [, command, sub] = line.split(' ');
      expect(cli).toContain(`### ${command} ${sub}`);
    }
  });
  it('publishes both how-to pages in the docs sidebar group', () => {
    const slugs = DOC_PAGES.filter((p) => p.group === 'How-to').map((p) => p.slug);
    expect(slugs).toEqual(expect.arrayContaining(['docs/how-to/edit-a-deck', 'docs/how-to/prompts-for-agents']));
  });
});
