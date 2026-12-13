// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, boot, en, url, useNotesPage } from '../helpers/presenter-page';
import { key } from '../helpers/page';

const laychip = (): string => $('.pnx-ui-laychip').textContent;

describe('the layout keys of the speaker page', () => {
  useNotesPage();

  it('flips between Notes first and Mark with S and steps through the presets with A', () => {
    boot();
    expect(laychip()).toContain(en['ui.preset.notes-first.name']);
    key('s');
    expect(laychip()).toContain(en['ui.preset.mark.name']);
    key('s');
    expect(laychip()).toContain(en['ui.preset.notes-first.name']);
    key('a');
    expect(laychip()).toContain(en['ui.preset.notes-left.name']);
  });

  it('takes ?layout= for this page load and stores nothing', () => {
    url('/notes.html?layout=notes-only');
    boot();
    expect(laychip()).toContain(en['ui.preset.notes-only.name']);
    expect(localStorage.getItem('pnyx:speaker-prefs-v1') ?? '').not.toContain('notes-only');
  });

  it('takes the next slide out of the page when it is set to off, and back', () => {
    boot();
    const next = (): HTMLElement => $('.pnx-ui-panel.next');
    const shown = (): boolean =>
      !!next().closest('.pnx-ui-work') && !next().classList.contains('hidden');
    expect(shown()).toBe(true);
    key(',');
    $('.pnx-ui-navb[data-tab="layout"]').click();
    const off = document.querySelector<HTMLElement>(
      '.pnx-ui-srowset[data-id="nextMode"] [data-v="off"]',
    );
    expect(off).not.toBeNull();
    off?.click();
    expect(shown()).toBe(false);
    document
      .querySelector<HTMLElement>('.pnx-ui-srowset[data-id="nextMode"] [data-v="single"]')
      ?.click();
    expect(shown()).toBe(true);
  });
});
