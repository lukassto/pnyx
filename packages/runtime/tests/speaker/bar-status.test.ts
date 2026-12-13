// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import type { LinkStatus } from '../../src/logic/link';
import type { Session } from '../../src/logic/session-types';
import { createStatus } from '../../src/speaker/bar/status';
import type { Ui } from '../../src/speaker/ui';
import { lastToast, testUi } from './settings/helpers';

/** A status over a scripted session link and a fake window. */
function setup(first: LinkStatus) {
  const { ui: base, clock } = testUi();
  let status: LinkStatus = first;
  let listener: (e: { t: string }) => void = () => undefined;
  const reconnect = vi.fn();
  const session = {
    status: () => status,
    on: (fn: typeof listener) => {
      listener = fn;
      return () => undefined;
    },
    reconnect,
    transports: () => ['broadcast'],
  } as unknown as Session;
  const open = vi.fn();
  const writeText = vi.fn(() => Promise.resolve());
  const win = {
    location: { href: 'https://example.test/notes.html' },
    open,
    navigator: { clipboard: { writeText } },
  };
  const ui = { ...base, session, env: { ...base.env, win } } as unknown as Ui;
  const changed = vi.fn();
  const st = createStatus(ui, changed);
  return {
    ui,
    clock,
    st,
    changed,
    reconnect,
    open,
    writeText,
    set: (s: LinkStatus) => {
      status = s;
      listener({ t: 'status' });
    },
  };
}

const popButtons = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('.pnx-ui-stpop .acts button'),
];
const popText = (): string => document.querySelector('.pnx-ui-stpop')!.textContent;

describe('the connection status', () => {
  it('walks from connecting to offline and back to live, repainting the chip', () => {
    const s = setup('waiting');
    const chip = s.st.build();
    document.body.append(chip);
    expect(s.st.state()).toBe('connecting');
    expect(chip.dataset.tip).toBeTruthy();
    s.clock.advance(60_000);
    expect(s.st.state()).toBe('off');
    expect(s.changed).toHaveBeenCalled();
    s.set('synced');
    expect(s.st.state()).toBe('on');
    expect(document.querySelector('.pnx-ui-app')?.getAttribute('data-link')).toBe('on');
    s.set('waiting');
    s.clock.advance(60_000);
    expect(s.st.state()).toBe('error');
    expect(s.st.update()).toBe(false);
    s.st.stop();
  });

  it('shows the live popover with its transports and copies or opens the audience link', async () => {
    const s = setup('synced');
    const chip = s.st.build();
    chip.click();
    expect(popText()).toContain('broadcast');
    popButtons()[0]!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(s.writeText).toHaveBeenCalledWith(expect.stringContaining('example.test'));
    expect(lastToast().length).toBeGreaterThan(0);
    chip.click();
    popButtons()[1]!.click();
    expect(s.open).toHaveBeenCalledWith(expect.any(String), '_blank', 'noopener');
    s.writeText.mockRejectedValueOnce(new Error('denied'));
    chip.click();
    popButtons()[0]!.click();
    await Promise.resolve();
    await Promise.resolve();
  });

  it('offers retry and cancel while connecting, resync when behind, reconnect when offline', () => {
    const c = setup('waiting');
    const chip = c.st.build();
    chip.click();
    popButtons()[0]!.click();
    expect(c.reconnect).toHaveBeenCalled();
    chip.click();
    popButtons()[1]!.click();
    expect(c.st.state()).toBe('off');
    chip.click();
    expect(popText()).toContain('pnyx');
    popButtons()[0]!.click();
    expect(c.reconnect).toHaveBeenCalledTimes(2);
    chip.click();
    popButtons()[1]!.click();
  });

  it('shows the error popover with details to copy', async () => {
    const s = setup('synced');
    const chip = s.st.build();
    s.set('waiting');
    s.clock.advance(60_000);
    expect(s.st.state()).toBe('error');
    chip.click();
    popButtons()[1]!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(s.writeText).toHaveBeenCalled();
    chip.click();
    popButtons()[0]!.click();
    expect(s.reconnect).toHaveBeenCalled();
  });
});
