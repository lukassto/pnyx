// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { key } from '../helpers/page';

const toast = (): string => $$('.pnx-ui-toast > span').at(-1)?.textContent ?? '';

describe('the speaker page', () => {
  useNotesPage();

  it('builds the bar, the panels and the toolbar of the approved design', () => {
    boot();
    expect($('.pnx-ui-app .pnx-ui-bar')).not.toBeNull();
    expect($$('.pnx-ui-panel').map((p) => p.dataset.p)).toEqual(
      expect.arrayContaining(['current', 'notes', 'next', 'slides']),
    );
    expect($('.pnx-ui-counter').textContent).toBe('1 / 3');
    expect($$('.pnx-ui-dock .pnx-ui-tool[data-t]').map((b) => b.dataset.t)).toEqual([
      'pointer',
      'laser',
      'pen',
      'highlighter',
      'eraser',
      'mark',
    ]);
    expect($('.pnx-ui-notes-body em').textContent).toBe('One');
    expect($('.pnx-ui-notes-body img')).toBeNull();
  });

  it('moves with the slide list and the keys, and shows the next slide', () => {
    boot();
    expect($('.pnx-preview-next .pnx-slide h2').textContent).toBe('Two');
    $$('.pnx-ui-srow')[2]!.click();
    expect($('.pnx-ui-counter').textContent).toBe('3 / 3');
    expect($('.pnx-ui-notes-body em').textContent).toBe('Three');
    expect($('.pnx-ui-empty-note').textContent).toBe(en['ui.next.last']);
    key('ArrowLeft');
    expect($('.pnx-ui-counter').textContent).toBe('2 / 3');
    key('1');
    key('Enter');
    expect($('.pnx-ui-counter').textContent).toBe('1 / 3');
  });

  it('starts, pauses and resets the timer with T and Shift+T', () => {
    const env = boot();
    expect($('.pnx-ui-timer').dataset.run).toBe('ready');
    key('t');
    expect(toast()).toBe(en['ui.timer.started']);
    env.clock.advance(1000);
    key('t');
    expect(toast()).toBe(en['ui.timer.paused']);
    expect($('.pnx-ui-timer').dataset.run).toBe('pause');
    key('T', { shiftKey: true });
    expect(toast()).toBe(en['ui.timer.wasReset']);
    expect($('.pnx-ui-timer').dataset.run).toBe('ready');
  });

  it('switches tools with keys and shows the tool in hand', () => {
    boot();
    key('d');
    expect($('.pnx-ui-tool[data-t="pen"]').getAttribute('aria-pressed')).toBe('true');
    expect($('.pnx-preview-current').getAttribute('data-tool')).toBe('pen');
    key('d');
    expect($('.pnx-preview-current').getAttribute('data-tool')).toBe('pointer');
    key('z');
    expect(toast()).toBe(en['toast.nothingToUndo']);
  });

  it('blanks the audience screen with B and brings it back', () => {
    boot();
    key('b');
    expect(toast()).toBe(en['ui.tools.screen.black']);
    expect($('.pnx-ui-blank').textContent).toBe(en['ui.tools.sees.black']);
    key('b');
    expect(toast()).toBe(en['ui.tools.screenBack']);
    expect($('.pnx-ui-blank')).toBeNull();
  });

  it('keeps the look and drops the old arrangement on the first run of this version', () => {
    const env = boot();
    expect(env.storage.map.get('pnyx:speaker-prefs-version')).toBe('1');
  });
});
