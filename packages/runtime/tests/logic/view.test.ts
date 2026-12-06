import { describe, expect, it } from 'vitest';
import {
  cycleView,
  pageOf,
  parseView,
  pickMode,
  redirectTarget,
  viewUrl,
} from '../../src/logic/view';

describe('view state', () => {
  it('defaults to the view of the page and reads mode, tab and hide', () => {
    expect(parseView('', 'deck')).toMatchObject({ mode: 'deck', tab: null, hideUi: false });
    expect(parseView('', 'notes').mode).toBe('presenter');
    expect(parseView('?mode=split&view=marks&hide=ui&follow=1', 'notes')).toEqual({
      mode: 'split',
      tab: 'marks',
      hideUi: true,
      follow: true,
    });
    expect(parseView('?mode=print', 'deck').mode).toBe('deck');
    expect(parseView('?mode=bogus&view=x', 'notes')).toMatchObject({
      mode: 'presenter',
      tab: null,
    });
  });
  it('maps views to pages', () => {
    expect(pageOf('deck')).toBe('deck');
    expect(pageOf('presenter')).toBe('notes');
    expect(pageOf('split')).toBe('notes');
  });
  it('redirects a link to the file that shows its view and keeps slide and step', () => {
    expect(redirectTarget('notes', 'https://x.test/d/notes.html?mode=deck&step=2#chart')).toBe(
      'https://x.test/d/index.html?mode=deck&step=2#chart',
    );
    expect(redirectTarget('deck', 'file:///d/index.html?mode=presenter#3')).toBe(
      'file:///d/notes.html?mode=presenter#3',
    );
    expect(redirectTarget('deck', 'https://x.test/d/?mode=split')).toBe(
      'https://x.test/d/notes.html?mode=split',
    );
  });
  it('stays on the page when the view belongs to it or no mode is given', () => {
    expect(redirectTarget('deck', 'https://x.test/index.html')).toBeNull();
    expect(redirectTarget('deck', 'https://x.test/index.html?mode=deck')).toBeNull();
    expect(redirectTarget('deck', 'https://x.test/index.html?mode=print')).toBeNull();
    expect(redirectTarget('notes', 'https://x.test/notes.html?mode=split')).toBeNull();
    expect(redirectTarget('notes', 'https://x.test/notes.html')).toBeNull();
  });
  it('builds the address of a view without the deck-only modes', () => {
    expect(viewUrl('https://x.test/notes.html?mode=split&view=marks&step=1#a', 'deck')).toBe(
      'https://x.test/index.html?mode=deck&step=1#a',
    );
    expect(viewUrl('https://x.test/index.html?mode=print#a', 'presenter', 'marks')).toBe(
      'https://x.test/notes.html?mode=presenter&view=marks#a',
    );
  });
  it('cycles deck, presenter, split', () => {
    expect(cycleView('deck')).toBe('presenter');
    expect(cycleView('split')).toBe('deck');
    expect(cycleView('deck', -1)).toBe('split');
  });
});

describe('start view', () => {
  const href = (page: string, q = ''): string => `https://x.test/d/${page}.html${q}`;
  it('picks the mode: the address first, then the start view, then the page', () => {
    expect(pickMode('deck', '?mode=split', 'presenter', '')).toBe('split');
    expect(pickMode('deck', '', 'split', '')).toBe('split');
    expect(pickMode('deck', '', 'auto', 'split')).toBe('deck');
    expect(pickMode('notes', '', 'auto', '')).toBe('presenter');
    expect(pickMode('notes', '', 'auto', 'split')).toBe('split');
    expect(pickMode('notes', '', 'auto', 'deck')).toBe('presenter');
    expect(pickMode('notes', '?mode=bogus', 'deck', '')).toBe('deck');
  });
  it('sends a page without ?mode to the start view and leaves other addresses alone', () => {
    expect(redirectTarget('deck', href('index'), 'presenter')).toBe(
      href('notes', '?mode=presenter'),
    );
    expect(redirectTarget('deck', href('index', '#3'), 'split')).toBe(
      href('notes', '?mode=split#3'),
    );
    expect(redirectTarget('notes', href('notes'), 'deck')).toBe(href('index', '?mode=deck'));
    expect(redirectTarget('notes', href('notes'), 'split')).toBeNull();
    expect(redirectTarget('deck', href('index'), 'auto')).toBeNull();
    expect(redirectTarget('deck', href('index'), 'deck')).toBeNull();
    // An explicit mode wins over the start view, and the deck-only modes are never moved.
    expect(redirectTarget('deck', href('index', '?mode=deck'), 'presenter')).toBeNull();
    expect(redirectTarget('deck', href('index', '?mode=print'), 'presenter')).toBeNull();
    expect(redirectTarget('deck', href('index', '?mode=overview'), 'split')).toBeNull();
  });
});
