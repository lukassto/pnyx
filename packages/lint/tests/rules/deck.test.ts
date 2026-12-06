import { describe, expect, it } from 'vitest';
import { notesLength, notesMissing, notesPace } from '../../src/rules/notes';
import { placeholderText } from '../../src/rules/placeholder';
import { cspMissing, customCode, externalUrl, reservedName } from '../../src/rules/safety';
import {
  heroStreak,
  motionReduced,
  noVisual,
  presenterText,
  repeatedLayout,
} from '../../src/rules/sequence';
import { deck, text } from '../fixtures/measure';

const types = (...list: string[]) => deck(list.map((type) => ({ type })));

describe('sequences', () => {
  it('flags the third identical layout in a row', () => {
    expect(repeatedLayout.check(types('cards', 'cards', 'cards'))[0]).toMatchObject({
      slide: 3,
      measured: 3,
      limit: 2,
    });
    expect(repeatedLayout.check(types('cards', 'cards', 'steps', 'cards', 'cards'))).toEqual([]);
  });
  it('flags the third large-type slide in a row', () => {
    expect(heroStreak.check(types('title', 'section', 'statement'))[0]).toMatchObject({ slide: 3 });
    expect(heroStreak.check(types('title', 'section', 'cards', 'statement', 'stat'))).toEqual([]);
  });
  it('flags a content slide without a visual element', () => {
    expect(noVisual.check(deck([{ visuals: 0 }]))).toHaveLength(1);
    expect(noVisual.check(deck([{ visuals: 0, type: 'statement' }, { visuals: 2 }]))).toEqual([]);
  });
  it('flags presenter text, marked or written as notes', () => {
    expect(presenterText.check(deck([{ presenter: ['#s-a .x'] }]))).toHaveLength(1);
    expect(
      presenterText.check(deck([{ texts: [text({ text: 'Notes: say hello' })] }])),
    ).toHaveLength(1);
    expect(
      presenterText.check(deck([{ texts: [text({ text: 'Release notes are short' })] }])),
    ).toEqual([]);
  });
  it('flags animations that run with reduced motion', () => {
    expect(
      motionReduced.check(deck([{}], { motion: { running: 2, selectors: ['div.a'] } }))[0],
    ).toMatchObject({ measured: 2 });
    expect(motionReduced.check(deck([{}]))).toEqual([]);
  });
});

describe('notes', () => {
  it('flags missing notes', () => {
    expect(notesMissing.check(deck([{ notesWords: 0 }, { notesWords: 3 }]))).toHaveLength(1);
  });
  it('flags a script over 300 words', () => {
    expect(notesLength.check(deck([{ notesWords: 301 }]))[0]).toMatchObject({ limit: 300 });
    expect(notesLength.check(deck([{ notesWords: 300 }]))).toEqual([]);
  });
  it('flags notes that take longer to say than the slide gets', () => {
    expect(notesPace.check(deck([{ notesWords: 150, timingSec: 30 }]))[0]).toMatchObject({
      measured: 60,
      limit: 30,
    });
    expect(
      notesPace.check(
        deck([
          { notesWords: 150, timingSec: 90 },
          { notesWords: 10, timingSec: 1 },
          { notesWords: 150, timingSec: 0 },
        ]),
      ),
    ).toEqual([]);
  });
});

describe('safety', () => {
  const files = (path: string, content: string) => deck([{}], { files: [{ path, text: content }] });
  it('flags files that load from the network but not links', () => {
    expect(
      externalUrl.check(files('index.html', '<img src="https://x.test/a.png">'))[0],
    ).toMatchObject({ selector: 'https://x.test/a.png', file: 'index.html' });
    expect(
      externalUrl.check(
        files('a.css', '@import "https://x.test/a.css"; a{background:url(//x.test/b.png)}'),
      ),
    ).toHaveLength(2);
    expect(
      externalUrl.check(files('index.html', '<link rel="stylesheet" href="https://x.test/s.css">')),
    ).toHaveLength(1);
    expect(
      externalUrl.check(
        files('index.html', '<a href="https://x.test">x</a><img src="images/a.png">'),
      ),
    ).toEqual([]);
  });
  it('flags html pages without a policy', () => {
    expect(cspMissing.check(files('index.html', '<html></html>'))).toHaveLength(1);
    expect(
      cspMissing.check(
        files('index.html', '<meta http-equiv="Content-Security-Policy" content="x">'),
      ),
    ).toEqual([]);
    expect(cspMissing.check(files('a.js', 'x'))).toEqual([]);
  });
  const custom = (html: string, ids: string[] = [], classes: string[] = []) =>
    deck([{ custom: [{ sel: '#s-a div', ids, classes, html }] }], { options: { trust: 'custom' } });
  it('flags reserved ids and classes in custom content', () => {
    expect(
      reservedName.check(custom('', ['pnx-data', 's-x', 'mine'], ['pnx-card', 'mine'])),
    ).toHaveLength(3);
    expect(reservedName.check(custom('', ['mine'], ['mine']))).toEqual([]);
  });
  it('flags code smells in custom content', () => {
    for (const html of [
      '<script>1</script>',
      'eval("1")',
      'new Function("x")',
      '<b onclick="x()">',
      'javascript:x',
      'fetch("/a")',
      'https://x.test',
    ]) {
      expect(customCode.check(custom(html)), html).toHaveLength(1);
    }
    expect(customCode.check(custom('<p>plain text</p>'))).toEqual([]);
  });
  it('flags any custom content in a strict deck', () => {
    const strict = deck([
      { custom: [{ sel: '#s-a div', ids: [], classes: [], html: '<p>x</p>' }] },
    ]);
    expect(customCode.check(strict)[0]).toMatchObject({ measured: 'strict deck' });
  });
});

describe('placeholder text', () => {
  it('is an error, so the build gate stops a deck that was never filled in', () => {
    expect(placeholderText).toMatchObject({ severity: 'error', tags: ['deterministic'] });
  });
  it('finds a template phrase on the slide and names it', () => {
    const found = placeholderText.check(
      deck([{ texts: [text({ text: 'The one thing to remember goes here.' })] }]),
    );
    expect(found).toEqual([
      expect.objectContaining({ slide: 1, measured: 'the one thing to remember goes here' }),
    ]);
  });
  it('leaves real text alone', () => {
    expect(
      placeholderText.check(deck([{ texts: [text({ text: 'Builds take four minutes' })] }])),
    ).toEqual([]);
  });
});
