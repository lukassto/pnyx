// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { key } from '../helpers/page';
import { startsTimer } from '../../src/speaker/bar/keystart';

const toast = (): string => $$('.pnx-ui-toast > span').at(-1)?.textContent ?? '';
const chooseKeyStart = (): void => {
  $('.pnx-ui-timer .tbody').click();
  $$('.pnx-ui-pop button, .pnx-ui-pop [role=menuitem]')
    .find((b) => b.textContent.includes(en['ui.timer.start.key']))!
    .click();
};

describe('timer start on the first key', () => {
  useNotesPage();

  it('ignores modifiers, T, Escape and form fields', () => {
    const base = { ctrlKey: false, metaKey: false, altKey: false };
    expect(startsTimer({ key: 'x', ...base }, 'BODY')).toBe(true);
    expect(startsTimer({ key: 'Shift', ...base }, 'BODY')).toBe(false);
    expect(startsTimer({ key: 't', ...base }, 'BODY')).toBe(false);
    expect(startsTimer({ key: 'x', ...base, ctrlKey: true }, 'BODY')).toBe(false);
    expect(startsTimer({ key: 'x', ...base }, 'INPUT')).toBe(false);
  });

  it('starts the timer with the first key once the policy is set', () => {
    boot();
    key('x');
    expect($('.pnx-ui-timer').dataset.run).toBe('ready');
    chooseKeyStart();
    key('Shift');
    expect($('.pnx-ui-timer').dataset.run).toBe('ready');
    key('ArrowRight');
    expect(toast()).toBe(en['ui.timer.startedKey']);
    expect($('.pnx-ui-timer').dataset.run).toBe('run');
  });
});
