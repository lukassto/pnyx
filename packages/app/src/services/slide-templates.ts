// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SlideInput } from '@pnyx/core';

/**
 * A short valid slide of each type, used when the presenter page inserts a slide. Texts are plain
 * prompts to overwrite. Types that need a file, such as `image` and `video`, have no template.
 */
const TEMPLATES: Readonly<Record<string, Record<string, unknown>>> = {
  title: { title: 'New title', subtitle: 'Say what this is about' },
  agenda: { title: 'Agenda', items: ['First topic', 'Second topic', 'Third topic'] },
  section: { title: 'New section' },
  statement: { text: 'One idea for this slide.' },
  stat: { value: '42', label: 'What this number means' },
  cards: {
    title: 'Three points',
    cards: [
      { title: 'First', text: 'Say it in a line.' },
      { title: 'Second', text: 'Say it in a line.' },
      { title: 'Third', text: 'Say it in a line.' },
    ],
  },
  compare: {
    title: 'Before and after',
    left: { title: 'Before', items: ['Old way', 'Pain point'] },
    right: { title: 'After', items: ['New way', 'Benefit'] },
  },
  steps: {
    title: 'Three steps',
    steps: [
      { title: 'One', text: 'Start here' },
      { title: 'Two', text: 'Then this' },
      { title: 'Three', text: 'Finish' },
    ],
  },
  table: {
    title: 'A small table',
    columns: ['Item', 'Value'],
    rows: [
      ['First', '1'],
      ['Second', '2'],
    ],
  },
  timeline: {
    title: 'What happens when',
    events: [
      { label: 'Now', title: 'Start', text: 'Where we are' },
      { label: 'Next', title: 'Then', text: 'What follows' },
      { label: 'Later', title: 'Goal', text: 'Where we end up' },
      { label: 'After', title: 'Review', text: 'What we learned' },
    ],
  },
  chart: {
    kind: 'bar',
    title: 'A small chart',
    labels: ['First', 'Second', 'Third'],
    series: [{ values: [3, 5, 4] }],
  },
  diagram: { title: 'A small diagram', source: 'flowchart LR\n  A[Start] --> B[Finish]' },
  quote: { text: 'A sentence worth remembering.', author: 'Who said it' },
  code: { title: 'A snippet', language: 'text', code: 'print("hello")' },
  links: {
    title: 'Learn more',
    links: [
      { label: 'First link', url: 'https://example.com/one' },
      { label: 'Second link', url: 'https://example.com/two' },
    ],
  },
  list: {
    title: 'Three points',
    items: [{ text: 'First point' }, { text: 'Second point' }, { text: 'Third point' }],
  },
  qr: { title: 'Scan to open', url: 'https://example.com' },
  demo: { title: 'Live demo', app: 'Terminal', text: 'Say what to switch to.' },
  scene: {
    title: 'How it flows',
    layout: 'row',
    nodes: [
      { id: 'start', label: 'Start' },
      { id: 'work', label: 'Work' },
      { id: 'done', label: 'Done' },
    ],
    edges: [
      { from: 'start', to: 'work' },
      { from: 'work', to: 'done' },
    ],
    packets: [{ id: 'dot', path: ['start', 'work', 'done'] }],
  },
  closing: { title: 'Thank you', text: 'Questions are welcome' },
};

export const TEMPLATE_TYPES: readonly string[] = Object.keys(TEMPLATES);

/** The slide for a type, or undefined when the type has no template. The id is left for core to make. */
export function slideTemplate(type: string): SlideInput | undefined {
  const fields = TEMPLATES[type];
  return fields === undefined ? undefined : ({ type, ...fields } as SlideInput);
}
