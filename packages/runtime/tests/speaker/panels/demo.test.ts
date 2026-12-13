// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createDemoChip } from '../../../src/speaker/panels/demo';
import type { Ui } from '../../../src/speaker/ui';

describe('the demo chip', () => {
  it('shows while a demo is open, and a click closes the demo', () => {
    const asked: boolean[] = [];
    let open = false;
    let listener: ((e: { t: string }) => void) | undefined;
    let stopped = false;
    const ui = {
      doc: document,
      t: (k: string) => k,
      session: {
        demo: (v: boolean) => asked.push(v),
        state: () => ({ demo: { v: open } }),
        on: (fn: (e: { t: string }) => void) => {
          listener = fn;
          return () => {
            stopped = true;
          };
        },
      },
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
    open = true;
    listener?.({ t: 'pointer' });
    expect(chip.el.hidden).toBe(true);
    listener?.({ t: 'state' });
    expect(chip.el.hidden).toBe(false);
    chip.stop();
    expect(stopped).toBe(true);
  });
});
