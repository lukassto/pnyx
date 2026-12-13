// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  buildBudget,
  budgetPopover,
  paintBudget,
  paintProgress,
} from '../../src/speaker/bar/budget';
import type { ClockInput } from '../../src/speaker/logic/clock';
import { testUi } from './settings/helpers';

const clock = (over: Partial<ClockInput> = {}): ClockInput => ({
  run: 'run',
  elapsed: 30,
  slideT: 30,
  spent: [null, null],
  idx: 0,
  budget: { sec: [60, 90], src: ['auto', 'set'], start: [0, 60], total: 150 },
  paceOn: true,
  tolerance: 15,
  ...over,
});

describe('the budget chip', () => {
  it('paints the ring and the time left, and the time over', () => {
    const { ui } = testUi();
    const chip = buildBudget(ui);
    paintBudget(ui, chip, clock());
    expect(chip.querySelector('b')?.textContent).toBe('00:30');
    expect(chip.querySelector<SVGElement>('.fg')?.style.strokeDashoffset).not.toBe('');
    paintBudget(ui, chip, clock({ slideT: 90 }));
    expect(chip.querySelector('b')?.textContent).toBe('+00:30');
    expect(chip.querySelector('small')?.textContent).toBe('over budget');
    paintBudget(ui, document.createElement('div'), clock());
  });

  it('opens the popover from the chip', () => {
    const { ui } = testUi();
    const chip = buildBudget(ui);
    document.body.append(chip);
    chip.click();
    expect(document.querySelector('.pnx-ui-budpop')).not.toBeNull();
  });
});

describe('the budget popover', () => {
  it('steps the time of the slide, returns to automatic and opens the timer settings', () => {
    const { ui } = testUi();
    const opened: string[] = [];
    ui.act.openSettings = (tab) => opened.push(String(tab));
    budgetPopover(ui, ui.kit.app);
    const buttons = [...document.querySelectorAll<HTMLElement>('.pnx-ui-budpop button')];
    expect(buttons).toHaveLength(5);
    buttons[1]!.click();
    expect(ui.prefs.get('overrides')).toEqual({ 0: 75 });
    buttons[0]!.click();
    expect(ui.prefs.get('overrides')[0]).toBe(45);
    buttons[2]!.click();
    expect(ui.prefs.get('overrides')[0]).toBe(120);
    buttons[3]!.click();
    expect(ui.prefs.get('overrides')).toEqual({});
    buttons[4]!.click();
    expect(opened).toEqual(['timer']);
    ui.prefs.set('budgetMode', 'fixed');
    ui.pops.closeAll();
  });
});

describe('the progress strip', () => {
  it('draws one segment per slide, marks the current and the overrun, and follows the time', () => {
    const { ui } = testUi();
    const pr = document.createElement('div');
    paintProgress(ui, pr, clock());
    expect(pr.querySelectorAll('i')).toHaveLength(2);
    expect(pr.querySelector('i')?.hasAttribute('data-cur')).toBe(true);
    paintProgress(ui, pr, clock({ idx: 1, slideT: 100, spent: [70, null], elapsed: 400 }));
    const segs = pr.querySelectorAll('i');
    expect(segs[0]?.hasAttribute('data-over')).toBe(true);
    expect(segs[1]?.hasAttribute('data-over')).toBe(true);
    ui.prefs.set('budgetRing', false);
    paintProgress(ui, pr, clock());
    expect(pr.style.display).toBe('none');
  });
});
