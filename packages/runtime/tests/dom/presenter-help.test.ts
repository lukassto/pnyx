// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { bootNotes } from '../../src/notes/main';
import { bootDeck } from '../../src/deck/main';
import { KEY_GROUPS } from '../../src/logic/keymap';
import { FakeChannel } from '../helpers/fakes';
import { track, stopNow, $, $$, boot, drop, en, useNotesPage } from '../helpers/presenter-page';
import { deckMarkup, key, makeEnv, notesMarkup } from '../helpers/page';

useNotesPage();

describe('help and hints', () => {
  it('lists every key of the map on the notes page and keeps focus management', () => {
    boot();
    $('button[aria-label="Keyboard help"]').click();
    const text = $('.pnx-help').textContent;
    for (const row of KEY_GROUPS.flatMap((g) => g.rows).filter((r) => r.page !== 'deck'))
      expect(text).toContain(en[row.label as keyof typeof en]);
    // The cheat sheet opens on its search field, and Escape from there closes it.
    expect(document.activeElement?.className).toBe('pnx-sheet-input');
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    expect($('.pnx-help').hidden).toBe(true);
  });
  it('shows the deck keys on the deck page, without the drawing keys', () => {
    const env = makeEnv(deckMarkup());
    track(bootDeck(env, { print: false, isStatic: true, reduced: false })!.destroy);
    const text = $('.pnx-help').textContent;
    expect(text).toContain(en['key.speaker']);
    expect(text).not.toContain(en['key.pen']);
  });
  it('shows the intro banner once and not again after Got it', () => {
    const env = boot();
    expect($('.pnx-banner').textContent).toContain(en['hint.views']);
    $$('.pnx-banner .pnx-btn')
      .find((b) => b.textContent === 'Got it')!
      .click();
    expect(document.querySelector('.pnx-banner')).toBeNull();
    expect(env.storage.map.get('pnyx:hints')).toContain('intro');
    stopNow();
    FakeChannel.hubs.clear();
    const again = makeEnv(notesMarkup());
    again.storage.setItem('pnyx:hints', env.storage.map.get('pnyx:hints')!);
    track(bootNotes(again)!);
    expect(document.querySelector('.pnx-banner')).toBeNull();
  });
  it('says where marks go: a badge on the tool and the pill, and a one-time hint', () => {
    boot();
    key('m');
    expect($('.pnx-hint-state').textContent).toBe(en['mark.visible']);
    expect($('.pnx-hint-state').getAttribute('data-mirror')).toBe('on');
    expect($('.pnx-tool[data-tool="mark"] .pnx-tool-state').textContent).toBe(
      en['mark.visibleShort'],
    );
    expect($('.pnx-toast').textContent).toBe(en['mark.firstHint']);
    key('m');
    key('Escape');
    key('m');
    // The hint is shown once: the toast of the next entry is gone.
    expect(document.querySelector('.pnx-toast')?.textContent ?? '').not.toBe(en['mark.firstHint']);
  });
  it('turns the badge to Private when marks are not mirrored, and keeps the pill out of the slide', () => {
    const env = boot();
    env.storage.setItem('pnyx:testdeck:mirror-marks', 'off');
    key('m');
    expect($('.pnx-hint-state').textContent).toBe(en['mark.private']);
    expect($('.pnx-hint-state').getAttribute('data-mirror')).toBe('off');
    expect($('.pnx-toast').textContent).toBe(en['mark.hintPrivate']);
    expect($('.pnx-hint').closest('.pnx-tools')).not.toBeNull();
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
