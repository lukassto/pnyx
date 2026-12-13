// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import type { Session } from '../../src/logic/session-types';
import type { DevApi } from '../../src/notes/host';
import type { MarkExport } from '../../src/notes/mark-export';
import type { Ui } from '../../src/speaker/ui';
import { viewCommands, type ViewPorts } from '../../src/speaker/views';
import { lastToast, testUi } from './settings/helpers';

const HREF = 'https://example.test/talk/notes.html?x=1';

/** A Ui whose window is a fake with a clipboard, `open`, `location` and `history`. */
function setup(opts: { open?: () => Window | null; copy?: () => Promise<void> } = {}) {
  const { ui: base } = testUi();
  const win = {
    location: { href: HREF, assign: vi.fn() },
    history: { replaceState: vi.fn() },
    open: vi.fn<(url: string, name: string) => Window | null>(opts.open ?? (() => ({}) as Window)),
    navigator: { clipboard: { writeText: vi.fn(opts.copy ?? (() => Promise.resolve())) } },
  };
  const reset = vi.fn();
  const ui = {
    ...base,
    env: { ...base.env, win },
    session: { snapshot: () => null } as unknown as Session,
    talk: { ...base.talk, reset },
  } as unknown as Ui;
  const exporter = { copy: vi.fn(() => Promise.resolve()), file: () => 'marks' };
  const postMarks = vi.fn<(file: string) => Promise<boolean>>(() => Promise.resolve(true));
  let dev: DevApi | null = { postMarks } as unknown as DevApi;
  const ports: ViewPorts = {
    exporter: exporter as unknown as MarkExport,
    dev: () => dev,
  };
  return {
    ui,
    win,
    reset,
    exporter,
    postMarks,
    cmds: viewCommands(ui, ports),
    noDev: () => (dev = null),
  };
}

const flush = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('the view commands', () => {
  it('switch to the presenter view in place and to the deck view by navigation', () => {
    const { cmds, win } = setup();
    cmds.presenter!();
    expect(win.history.replaceState).toHaveBeenCalled();
    cmds.deck!();
    expect(win.location.assign).toHaveBeenCalledTimes(1);
  });

  it('open the second screen and the handout, and report a blocked window', () => {
    const ok = setup();
    ok.cmds.second!();
    expect(ok.win.open.mock.calls[0]![0]).toContain('follow=1');
    expect(lastToast()).toContain('projector');
    ok.cmds.handout!();
    expect(ok.win.open.mock.calls[1]![0]).toContain('mode=print');
    const blocked = setup({ open: () => null });
    blocked.cmds.handout!();
    expect(lastToast().length).toBeGreaterThan(0);
    const thrown = setup({
      open: () => {
        throw new Error('no');
      },
    });
    thrown.cmds.second!();
    expect(thrown.win.open).toHaveBeenCalled();
  });

  it('copy the link and report when copying fails', async () => {
    const ok = setup();
    ok.cmds.link!();
    await flush();
    expect(ok.win.navigator.clipboard.writeText).toHaveBeenCalledWith(HREF);
    const bad = setup({ copy: () => Promise.reject(new Error('denied')) });
    bad.cmds.link!();
    await flush();
    expect(lastToast().length).toBeGreaterThan(0);
  });

  it('export, send and reset', async () => {
    const s = setup();
    s.cmds.exportMarks!();
    expect(s.exporter.copy).toHaveBeenCalled();
    s.cmds.sendMarks!();
    await flush();
    expect(s.postMarks).toHaveBeenCalledWith('marks');
    s.postMarks.mockResolvedValueOnce(false);
    s.cmds.sendMarks!();
    await flush();
    s.noDev();
    s.cmds.sendMarks!();
    s.cmds.resetTimer!();
    expect(s.reset).toHaveBeenCalled();
    s.cmds.fullscreen!();
  });
});
