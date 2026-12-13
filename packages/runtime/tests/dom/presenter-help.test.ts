// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { bootDeck } from '../../src/deck/main';

import { track, $, $$, boot, drop, en, useNotesPage } from '../helpers/presenter-page';
import { deckMarkup, key, makeEnv } from '../helpers/page';

useNotesPage();

describe('help and hints', () => {
  it('shows the deck keys on the deck page, without the drawing keys', () => {
    const env = makeEnv(deckMarkup());
    track(bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy);
    const text = $('.pnx-help').textContent;
    expect(text).toContain(en['key.speaker']);
    expect(text).not.toContain(en['key.pen']);
  });
  it('says where marks go: a badge on the tool and the pill, and a one-time hint', () => {
    boot();
    key('m');
    expect($('.pnx-hint-state').textContent).toBe(en['mark.visible']);
    expect($('.pnx-hint-state').getAttribute('data-mirror')).toBe('on');
    expect($('.pnx-ui-tool[data-tool="mark"] .pnx-tool-state').textContent).toBe(
      en['mark.visibleShort'],
    );
    expect($('.pnx-ui-toast:last-child > span').textContent).toBe(en['mark.firstHint']);
    key('m');
    key('Escape');
    key('m');
    // The hint is shown once: the toast of the next entry is gone.
    expect(document.querySelector('.pnx-ui-toast:last-child > span')?.textContent ?? '').not.toBe(
      en['mark.firstHint'],
    );
  });
  it('turns the badge to Private when marks are not mirrored, and keeps the pill out of the slide', () => {
    const env = boot();
    env.storage.setItem('pnyx:testdeck:mirror-marks', 'off');
    key('m');
    expect($('.pnx-hint-state').textContent).toBe(en['mark.private']);
    expect($('.pnx-hint-state').getAttribute('data-mirror')).toBe('off');
    expect($('.pnx-ui-toast:last-child > span').textContent).toBe(en['mark.hintPrivate']);
    expect($('.pnx-hint').closest('.pnx-ui-dock')).not.toBeNull();
    expect($('.pnx-preview-current').querySelector('.pnx-hint')).toBeNull();
  });
});

describe('export', () => {
  it('exposes the marks as notes lines and the marks file', () => {
    boot();
    key('m');
    drop(300, 225);
    const exported = (
      window as unknown as {
        pnyx: { exportMarks(): { markdown: string; file: { marks: { slideId: string }[] } } };
      }
    ).pnyx.exportMarks();
    expect(exported.markdown).toContain('- [ ] (1) @ 0.30,0.40');
    expect(exported.file.marks[0]?.slideId).toBe('s0');
  });
  it('copies the marks to the clipboard with a toast', async () => {
    boot();
    let copied = '';
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: (t: string) => ((copied = t), Promise.resolve()) },
      configurable: true,
    });
    key('m');
    drop(300, 225);
    key('Escape');
    key('Escape');
    $$('.pnx-mtools .pnx-btn')[0]!.click();
    await Promise.resolve();
    expect(copied).toContain('# Marks: Test deck');
  });
});
