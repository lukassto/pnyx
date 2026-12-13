// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, en, useNotesPage } from '../../helpers/presenter-page';

describe('the phone remote bar', () => {
  useNotesPage();

  it('switches the panel tab and moves between slides', () => {
    boot();
    const tabs = $$('.pnx-ui-pnav button[data-t]');
    expect(tabs.map((b) => b.textContent)).toEqual([
      en['ui.phone.cur'],
      en['ui.phone.notes'],
      en['ui.phone.next'],
      en['ui.phone.slides'],
    ]);
    tabs[1]!.click();
    expect($('.pnx-ui-work').dataset.tab).toBe('notes');
    expect(tabs.map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ]);
    // Next walks the build steps of the slide first, then moves on; Previous walks back.
    const counter = () => $('.pnx-ui-counter').textContent;
    for (let i = 0; i < 6 && counter() === '1 / 3'; i++) $('.pnx-ui-pnav .go:not(.ghost)').click();
    expect(counter()).toBe('2 / 3');
    for (let i = 0; i < 6 && counter() === '2 / 3'; i++) $('.pnx-ui-pnav .go.ghost').click();
    expect(counter()).toBe('1 / 3');
    expect($('.pnx-ui-pnav .go.ghost').getAttribute('aria-label')).toBe(en['ui.phone.prev']);
  });
});
