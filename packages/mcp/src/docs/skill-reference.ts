// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CUE_KINDS, DEFAULTS, SLIDE_TYPES, describeSlideTypes } from '@pnyx/core';
import { BUILTIN_LAYOUTS, BUILTIN_THEMES, createLayoutRegistry } from '@pnyx/render';
import { JUDGEMENT_PATTERNS, LAYOUT_GUIDE, THEME_GUIDE } from '../messages/guide';

export interface RuleData {
  readonly id: string;
  readonly code: string;
  readonly severity: string;
  readonly tags: readonly string[];
  readonly summary: string;
  readonly fix: string;
}

const NOTE =
  'Generated from the schema and the render data. Do not edit by hand, run `pnpm --filter @pnyx/mcp docs:generate`.';

export function layoutsMd(): string {
  const fields = new Map(
    createLayoutRegistry({ builtin: BUILTIN_LAYOUTS })
      .list()
      .map((l) => [l.type, l.fields] as const),
  );
  const rows = SLIDE_TYPES.map((type) => {
    const guide = LAYOUT_GUIDE[type];
    return `| \`${type}\` | ${guide?.use ?? ''} | ${(fields.get(type) ?? []).map((f) => `\`${f}\``).join(', ')} | ${guide?.limits ?? ''} |`;
  });
  const shapes = describeSlideTypes().flatMap((d) => [
    `### \`${d.type}\``,
    '',
    ...d.fields.map((f) => `- \`${f.name}${f.required ? '' : '?'}\`: ${f.shape}`),
    '',
    '```json',
    JSON.stringify(d.example),
    '```',
    '',
  ]);
  return [
    '# Layouts',
    '',
    NOTE,
    '',
    `A deck has at most ${DEFAULTS.deck.maxSlides} slides. Every slide has an \`id\`, \`notes\` and a \`type\`. Read only the types you use: \`pnyx layout show <type>\` prints one type as a deck.md block, \`deck_catalog\` returns them over MCP, \`pnyx layout list --json\` adds project layouts.`,
    '',
    'Text has a character limit and a word limit, and both apply. A statement of 30 words fails the word limit even when it is short in characters.',
    '',
    '| Type | Use it for | Fields | Limits |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
    '## Field shapes and examples',
    '',
    'A trailing `?` marks an optional field. Every example is a valid slide. Put `notes` inside the slide object.',
    '',
    `Notes may hold cue lines for what the speaker does, one line each after the sentence it belongs to: ${CUE_KINDS.map((kind) => `\`[${kind}]\``).join(', ')}. \`[point N]\` takes the number of an item of the slide, \`[pause]\` and \`[time]\` take a duration such as \`5s\` or \`2m\`.`,
    '',
    ...shapes,
    'Raw `html` and `custom` slides need trust level `extended`, see [trust levels](trust-levels.md).',
    '',
  ].join('\n');
}

export function themeNames(): string[] {
  return Object.keys(BUILTIN_THEMES).sort();
}

export function themeMd(name: string): string {
  const theme = (BUILTIN_THEMES as Record<string, (typeof BUILTIN_THEMES)['cyan-mint']>)[name];
  if (theme === undefined) return '';
  const colours = Object.entries(theme.colors).map(([k, v]) => `| \`${k}\` | \`${v}\` |`);
  const font = (f: { family: string }): string => f.family;
  return [
    `# Theme ${name}`,
    '',
    NOTE,
    '',
    THEME_GUIDE[name] ?? '',
    '',
    `Mode: ${theme.mode}. Aspect ratio: ${theme.aspect}. Fonts: ${font(theme.fonts.heading)} for headings, ${font(theme.fonts.body)} for text, ${font(theme.fonts.mono)} for code.`,
    '',
    "Set it with `setTheme` (needs the person's agreement) or `theme: " +
      name +
      '` in the frontmatter.',
    '',
    '| Colour | Value |',
    '| --- | --- |',
    ...colours,
    '',
  ].join('\n');
}

export function antiPatternsMd(rules: readonly RuleData[]): string {
  const row = (r: RuleData): string =>
    `| \`${r.id}\` | \`${r.code}\` | ${r.severity} | ${r.summary} | ${r.fix} |`;
  const head = ['| Rule | Code | Severity | What | Fix |', '| --- | --- | --- | --- | --- |'];
  const by = (tag: string, not: string) =>
    rules.filter((r) => r.tags.includes(tag) && !r.tags.includes(not));
  return [
    '# Anti-patterns',
    '',
    NOTE,
    '',
    'Each pattern has a tag. `lint` is found from the deck text alone (`deck_validate`). `browser` needs a rendered page (`deck_validate` with `browser`, `deck_render`). `llm` needs your judgement.',
    '',
    '## Tag lint',
    '',
    ...head,
    ...by('deterministic', '').map(row),
    '',
    '## Tag browser',
    '',
    ...head,
    ...by('browser', 'deterministic').map(row),
    '',
    '## Tag llm',
    '',
    ...rules
      .filter((r) => r.tags.includes('llm'))
      .map((r) => `- **${r.id}**: ${r.summary} Fix: ${r.fix}`),
    ...JUDGEMENT_PATTERNS.map((p) => `- **${p.name}**: ${p.why} Fix: ${p.fix}`),
    '',
  ].join('\n');
}
