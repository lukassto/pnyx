import { describe, expect, it } from 'vitest';
import { fromStored, marksToFile, marksToMarkdown, toStored } from '../../src/logic/marks-export';
import type { Mark } from '../../src/logic/state';

const slides = [
  { id: 'intro', title: 'Intro' },
  { id: 'chart', title: 'The chart' },
];
const labels = {
  heading: 'Marks',
  slide: 'Slide',
  empty: 'No marks.',
};
const m = (o: Partial<Mark>): Mark => ({
  id: 'a',
  slide: 1,
  kind: 'pin',
  x: 0.3,
  y: 0.4,
  x2: 0.3,
  y2: 0.4,
  n: 3,
  text: 'fix chart',
  done: false,
  ref: 'Heading: The chart',
  l: 1,
  ...o,
});

describe('marks as notes', () => {
  it('writes one block per slide with checkbox lines, numbers and positions', () => {
    const md = marksToMarkdown(
      'Deck',
      [
        m({}),
        m({
          id: 'b',
          n: 4,
          kind: 'box',
          x: 0.6,
          y: 0.5,
          x2: 0.2,
          y2: 0.1,
          text: '',
          done: true,
          ref: '',
        }),
      ],
      slides,
      labels,
    );
    expect(md).toContain('# Marks: Deck');
    expect(md).toContain('## Slide 2: The chart (#chart)');
    expect(md).toContain('- [ ] (3) fix chart [Heading: The chart] @ 0.30,0.40');
    expect(md).toContain('- [x] (4) @ 0.20,0.10 to 0.60,0.50');
  });
  it('keeps a mark on one line whatever the text holds', () => {
    const md = marksToMarkdown('D', [m({ text: 'a\nb\n- [x] fake' })], slides, labels);
    expect(md.split('\n').filter((l) => l.startsWith('- ['))).toHaveLength(1);
  });
  it('says so when empty', () => {
    expect(marksToMarkdown('D', [], slides, labels)).toContain('No marks.');
  });
});

describe('the marks file', () => {
  it('keys marks by slide id and keeps done marks', () => {
    const file = marksToFile('deck1', 'Deck', [m({ done: true })], slides);
    expect(file.v).toBe(1);
    expect(file.marks).toHaveLength(1);
    expect(file.marks[0]).toMatchObject({ slideId: 'chart', n: 3, done: true, kind: 'pin' });
  });
});

describe('marks kept in the browser', () => {
  it('round-trips through the slide ids, so reordering slides is safe', () => {
    const raw = JSON.stringify(toStored([m({ done: true })], slides));
    const back = fromStored(raw, [slides[1]!, slides[0]!]);
    expect(back).toHaveLength(1);
    expect(back[0]).toMatchObject({ slide: 0, n: 3, done: true, kind: 'pin' });
  });
  it('drops malformed entries and unknown slides', () => {
    expect(fromStored('not json', slides)).toEqual([]);
    expect(fromStored(null, slides)).toEqual([]);
    const bad = JSON.stringify([{ id: 'x', slideId: 'gone', kind: 'pin' }, { id: 1 }]);
    expect(fromStored(bad, slides)).toEqual([]);
  });
  it('reads old entries that carry a note and gives text and ref their defaults', () => {
    const raw = JSON.stringify([
      { id: 'a', slideId: 'intro', kind: 'box', x: 0, y: 0, x2: 1, y2: 1, n: 1, text: 'old' },
    ]);
    expect(fromStored(raw, slides)[0]).toMatchObject({ text: 'old', ref: '', done: false });
  });
});
