// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK, exportLook, PROFILES } from '../../src/logic/look';
import {
  $,
  button,
  fileOf,
  flush,
  paste,
  settingsPage,
  settingsText,
  toast,
} from '../helpers/settings-page';

const { boot } = settingsPage();

describe('profiles', () => {
  it('applies Projector, marks it pressed, and Undo returns to the defaults', () => {
    const env = boot();
    button('Projector').click();
    expect(toast()).toContain('Projector profile');
    expect(button('Projector').getAttribute('aria-pressed')).toBe('true');
    expect(button('Laptop').getAttribute('aria-pressed')).toBe('false');
    expect(env.storage.map.get('pnyx:box-width')).toBe(PROFILES.projector.boxWidth);
    $('.pnx-toast-action').click();
    expect(env.storage.map.has('pnyx:box-width')).toBe(false);
    expect(button('Projector').getAttribute('aria-pressed')).toBe('false');
  });
  it('applies Laptop on top of a Projector look', () => {
    const env = boot();
    button('Projector').click();
    button('Laptop').click();
    expect(button('Laptop').classList.contains('is-on')).toBe(true);
    expect(env.storage.map.has('pnyx:box-width')).toBe(false);
    expect(env.storage.map.get('pnyx:pointer-size')).toBe('medium');
  });
});

describe('export', () => {
  it('copies the settings text, and says when copying is not allowed', async () => {
    boot();
    let copied = '';
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: (t: string) => ((copied = t), Promise.resolve()) },
      configurable: true,
    });
    button('Copy as text').click();
    await flush();
    expect(JSON.parse(copied)).toMatchObject({ pnyx: 'settings', v: 1, profile: 'custom' });
    expect(toast()).toContain('Settings copied');
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
      configurable: true,
    });
    button('Copy as text').click();
    await flush();
    expect(toast()).toContain('Copying is not allowed');
  });
  it('saves a file with the settings and releases the address later', () => {
    const env = boot();
    const made: Blob[] = [];
    const revoked: string[] = [];
    const urlApi = window.URL as unknown as Record<string, unknown>;
    urlApi.createObjectURL = (b: Blob) => (made.push(b), 'blob:x');
    urlApi.revokeObjectURL = (u: string) => void revoked.push(u);
    button('Export settings').click();
    expect(made).toHaveLength(1);
    expect(toast()).toContain('pnyx-settings.pnyx');
    expect(revoked).toEqual([]);
    env.clock.advance(10_000);
    expect(revoked).toEqual(['blob:x']);
  });
});

describe('import by pasted text', () => {
  it('applies valid text, clears the box, and Undo restores the previous values', () => {
    const env = boot();
    paste().value = settingsText({ ...DEFAULT_LOOK, boxWidth: 'bold' });
    button('Apply text').click();
    expect(toast()).toContain('Settings imported');
    expect(env.storage.map.get('pnyx:box-width')).toBe('bold');
    expect(paste().value).toBe('');
    $('.pnx-toast-action').click();
    expect(env.storage.map.has('pnyx:box-width')).toBe(false);
  });
  it('applies presenter settings that come with the file', () => {
    const env = boot();
    paste().value = settingsText({ blackout: 'white' });
    button('Apply text').click();
    expect(toast()).toContain('Settings imported');
    expect(env.storage.map.get('pnyx:blackout')).toBe('white');
  });
  it('refuses each kind of bad text with its message and keeps the text', () => {
    const env = boot();
    const container = (over: Record<string, unknown>): string =>
      JSON.stringify({ pnyx: 'settings', v: 1, profile: 'custom', values: {}, ...over });
    const cases: [string, string][] = [
      ['not json', 'not valid JSON'],
      [container({ pnyx: 'marks' }), 'container kind'],
      [container({ v: 'x' }), 'no valid version'],
      [container({ v: 2 }), 'newer pnyx'],
      [container({ profile: 'huge' }), 'unknown profile'],
      [container({ values: [] }), 'Refused'],
      [settingsText({ boxWidth: 'gigantic' }), '"boxWidth" is not allowed'],
      [settingsText({ nonsense: 'x' }), '"nonsense" is not allowed'],
    ];
    for (const [text, message] of cases) {
      paste().value = text;
      button('Apply text').click();
      expect(toast(), text).toContain(message);
      expect(paste().value).toBe(text);
    }
    expect([...env.storage.map.keys()].filter((k) => !k.includes(':testdeck:'))).toEqual([]);
  });
  it('does not apply anything when one value of a file is bad', () => {
    const env = boot();
    paste().value = settingsText({ boxWidth: 'bold', pinSize: 'enormous' });
    button('Apply text').click();
    expect(env.storage.map.has('pnyx:box-width')).toBe(false);
  });
  it('keeps keys typed in the box away from the deck shortcuts', () => {
    boot();
    const before = $('.pnx-caption-text').textContent;
    paste().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect($('.pnx-caption-text').textContent).toBe(before);
  });
});

describe('import by file and by drop', () => {
  it('reads a chosen file', async () => {
    const env = boot();
    const input = $<HTMLInputElement>('.pnx-transfer input[type="file"]');
    Object.defineProperty(input, 'files', {
      value: [fileOf(settingsText({ ...DEFAULT_LOOK, penWidth: 'thick' }))],
    });
    input.dispatchEvent(new Event('change'));
    await flush();
    expect(env.storage.map.get('pnyx:pen-width')).toBe('thick');
    expect(toast()).toContain('Settings imported');
  });
  it('does nothing when the file dialog returns without a file', async () => {
    const env = boot();
    const input = $<HTMLInputElement>('.pnx-transfer input[type="file"]');
    Object.defineProperty(input, 'files', { value: [] });
    input.dispatchEvent(new Event('change'));
    await flush();
    expect(env.storage.map.has('pnyx:pen-width')).toBe(false);
  });
  it('opens the file dialog from the Import settings button', () => {
    boot();
    let clicked = 0;
    $('.pnx-transfer input[type="file"]').addEventListener('click', () => {
      clicked++;
    });
    button('Import settings').click();
    expect(clicked).toBe(1);
  });
  it('reads a file dropped on the panel, and refuses a bad one', async () => {
    const env = boot();
    const panel = $('.pnx-settings');
    const drop = (text: string | undefined) => {
      const e = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(e, 'dataTransfer', {
        value: { files: text === undefined ? [] : [fileOf(text)] },
      });
      panel.dispatchEvent(e);
      return e;
    };
    expect(drop(settingsText({ ...DEFAULT_LOOK, hlWidth: 'thick' })).defaultPrevented).toBe(true);
    await flush();
    expect(env.storage.map.get('pnyx:hl-width')).toBe('thick');
    drop('garbage');
    await flush();
    expect(toast()).toContain('not valid JSON');
    const over = new Event('dragover', { cancelable: true });
    panel.dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
  });
});

describe('round trip', () => {
  it('imports what the export function wrote', () => {
    const env = boot();
    paste().value = exportLook({ ...DEFAULT_LOOK, ...PROFILES.projector });
    button('Apply text').click();
    expect(button('Projector').getAttribute('aria-pressed')).toBe('true');
    expect(env.storage.map.get('pnyx:pointer-size')).toBe('xl');
  });
});
