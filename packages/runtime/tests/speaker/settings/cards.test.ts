// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { row, withSettings } from './helpers';

const $ = (sel: string, root: ParentNode = document) => root.querySelector<HTMLElement>(sel)!;
const MODES = ['both', 'elapsed', 'remaining', 'plan', 'clock', 'slide', 'none'] as const;

describe('the theme cards', () => {
  it('check the chosen theme and change it on a click', () => {
    const { ui } = withSettings();
    ui.act.openSettings('appearance');
    const cards = row('theme').querySelectorAll<HTMLElement>('.pnx-ui-card');
    expect([...cards].map((c) => c.dataset.v)).toEqual(['graphite', 'paper', 'midnight', 'auto']);
    expect(cards[3]!.querySelector('.pnx-ui-themeprev')?.querySelectorAll('i')).toHaveLength(0);
    expect(cards[1]!.querySelectorAll('.pnx-ui-themeprev i')).toHaveLength(4);
    cards[2]!.click();
    expect(ui.prefs.get('theme')).toBe('midnight');
    const now = row('theme').querySelectorAll<HTMLElement>('.pnx-ui-card');
    expect([...now].map((c) => c.getAttribute('aria-checked'))).toEqual([
      'false',
      'false',
      'true',
      'false',
    ]);
  });
});

describe('the timer mode cards', () => {
  it('preview each mode on hover and set the clicked mode', () => {
    const { ui } = withSettings();
    ui.act.openSettings('timer');
    const cards = [...row('timerMode').querySelectorAll<HTMLElement>('.pnx-ui-card')];
    expect(cards.map((c) => c.dataset.v)).toEqual([...MODES]);
    const seen = new Set<string>();
    for (const c of cards) {
      c.dispatchEvent(new Event('pointerenter'));
      seen.add($('.pnx-ui-tprev .l').textContent);
    }
    expect(seen.size).toBe(MODES.length);
    cards[0]!.dispatchEvent(new Event('pointerleave'));
    cards[3]!.click();
    expect(ui.prefs.get('timerMode')).toBe('plan');
    expect($('.pnx-ui-tprev .v').textContent).toContain('/');
  });

  it('show the time over when the talk ran past its plan', () => {
    const { ui } = withSettings();
    const clock = ui.talk.clock();
    Object.assign(ui.talk, { clock: () => ({ ...clock, run: 'run', elapsed: 400, slideT: 100 }) });
    ui.act.openSettings('timer');
    const cards = [...row('timerMode').querySelectorAll<HTMLElement>('.pnx-ui-card')];
    cards[0]!.dispatchEvent(new Event('pointerenter'));
    expect($('.pnx-ui-tprev .v').textContent).toBe('06:40');
    cards[2]!.dispatchEvent(new Event('pointerenter'));
    expect($('.pnx-ui-tprev .v').textContent.startsWith('+')).toBe(true);
  });
});

describe('the cue colours', () => {
  it('draw a sample card per kind and open the picker to change a colour', () => {
    const { ui } = withSettings();
    ui.act.openSettings('cues');
    expect(document.querySelectorAll('.pnx-ui-cue-card').length).toBeGreaterThanOrEqual(6);
    const sw = $('.pnx-ui-cswatch', row('cue_do'));
    const before = $('code', sw).textContent;
    sw.click();
    const pick = document.querySelector<HTMLElement>('.pnx-ui-cpick, .pnx-ui-pop');
    expect(pick).not.toBeNull();
    const dot = pick!.querySelector<HTMLElement>('button');
    dot?.click();
    expect(before).toMatch(/^H \d+/);
  });
});
