// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createDemoChip } from '../../../src/speaker/panels/demo';
import type { Ui } from '../../../src/speaker/ui';

describe('the demo chip', () => {
  it('shows while a demo is open, and a click closes the demo', () => {
    const asked: boolean[] = [];
    const ui = {
      doc: document,
      t: (k: string) => k,
      session: { demo: (open: boolean) => asked.push(open) },
    } as unknown as Ui;
    const chip = createDemoChip(ui);
    expect(chip.el.hidden).toBe(true);
    expect(chip.el.textContent).toBe('media.demoOpen');
    chip.paint(true);
    expect(chip.el.hidden).toBe(false);
    chip.el.click();
    expect(asked).toEqual([false]);
    chip.paint(false);
    expect(chip.el.hidden).toBe(true);
  });
});
