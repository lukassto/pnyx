/** One valid slide per type. Tests clone and break them. */
import type { SlideType } from '../../src/schema/slide';

export const VALID_SLIDES: Record<SlideType, Record<string, unknown>> = {
  title: {
    type: 'title',
    title: 'Hello',
    subtitle: 'World',
    kicker: 'Intro',
    author: 'Ada',
    date: '2026-12-02',
  },
  agenda: { type: 'agenda', title: 'Plan', items: ['One', 'Two', 'Three'] },
  section: { type: 'section', title: 'Part one', kicker: 'First', text: 'Why it matters' },
  statement: { type: 'statement', text: 'Short and clear.' },
  stat: { type: 'stat', value: '92%', label: 'of talks run over' },
  cards: {
    type: 'cards',
    cards: [
      { title: 'One', text: 'First idea.' },
      { title: 'Two', text: 'Second idea.', tone: 'good', icon: 'star' },
    ],
  },
  compare: {
    type: 'compare',
    left: { title: 'Before', items: ['Slow'], tone: 'bad' },
    right: { title: 'After', items: ['Fast', 'Clear'], tone: 'good' },
  },
  scene: {
    type: 'scene',
    title: 'One round',
    layout: 'row',
    nodes: [
      { id: 'ask', label: 'Ask' },
      { id: 'act', label: 'Act' },
      { id: 'check', label: 'Check' },
    ],
    edges: [
      { from: 'ask', to: 'act' },
      { from: 'act', to: 'check' },
      { from: 'check', to: 'ask', route: 'arc-over' },
    ],
    packets: [{ id: 'dot', path: ['ask', 'act', 'check', 'ask'] }],
    steps: [{ caption: 'Start with a question.' }, { highlight: ['check'] }],
  },
  steps: {
    type: 'steps',
    loop: true,
    steps: [{ title: 'Draft' }, { title: 'Check', text: 'Fix errors' }, { title: 'Ship' }],
  },
  table: {
    type: 'table',
    columns: ['A', 'B'],
    rows: [
      ['1', '2'],
      ['3', '4'],
    ],
    highlight: 2,
  },
  timeline: {
    type: 'timeline',
    events: [1, 2, 3, 4].map((n) => ({ label: `Q${n}`, title: `Phase ${n}`, text: 'Detail' })),
  },
  quote: { type: 'quote', text: 'Less is more.', author: 'Someone', source: 'A book' },
  code: {
    type: 'code',
    language: 'ts',
    code: 'const a = 1;\nconst b = 2;',
    highlight: [2],
    caption: 'Two lines',
  },
  image: { type: 'image', images: [{ src: 'images/a.png', alt: 'A diagram', caption: 'Fig 1' }] },
  chart: {
    type: 'chart',
    kind: 'bar',
    title: 'Revenue by quarter',
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    series: [{ values: [12, 18, 15, 24] }],
    highlight: 4,
    unit: 'M',
  },
  diagram: { type: 'diagram', title: 'Flow', source: 'flowchart LR\n  A[Write] --> B[Build]' },
  links: {
    type: 'links',
    links: [
      { label: 'Docs', url: 'docs/index.md' },
      { label: 'Site', url: 'https://example.org', note: 'Home' },
    ],
  },
  list: {
    type: 'list',
    title: 'Points',
    items: [
      { text: 'First point', icon: 'check' },
      { text: 'Second point', description: 'With a line under it', tone: 'accent' },
      { text: 'Third point', tone: 'bad' },
    ],
  },
  qr: { type: 'qr', url: 'https://example.org', caption: 'Scan me' },
  video: {
    type: 'video',
    title: 'Recording',
    youtube: 'a1B2c3D4ecQ',
    poster: 'images/poster.png',
    start: 5,
  },
  demo: {
    type: 'demo',
    title: 'Live',
    url: 'http://localhost:5173',
    mode: 'embed',
    text: 'Open the dashboard.',
  },
  closing: {
    type: 'closing',
    title: 'Thanks',
    text: 'Questions?',
    url: 'https://example.org',
    qr: true,
  },
};

export const clone = <T>(value: T): T => structuredClone(value);

export function minimalDeck(slideCount = 2) {
  return {
    meta: { title: 'Test deck' },
    slides: Array.from({ length: slideCount }, (_, i) => ({
      type: 'statement',
      text: `Slide number ${i + 1}`,
      notes: `Notes ${i + 1}`,
    })),
  };
}
