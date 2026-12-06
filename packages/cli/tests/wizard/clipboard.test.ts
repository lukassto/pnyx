import { describe, expect, it } from 'vitest';
import { createClipboard } from '../../src/wizard/clipboard';
import type { ClipboardDeps } from '../../src/wizard/clipboard';

function setup(over: Partial<ClipboardDeps> & { files?: string[]; ok?: boolean } = {}) {
  const runs: { argv: readonly string[]; input: string }[] = [];
  const deps: ClipboardDeps = {
    platform: 'linux',
    path: '/usr/bin:/opt/bin',
    pathExt: undefined,
    isExecutable: (f) => (over.files ?? []).includes(f),
    run: (argv, input) => (runs.push({ argv, input }), Promise.resolve(over.ok ?? true)),
    ...over,
  };
  return { clip: createClipboard(deps), runs };
}

describe('the clipboard port', () => {
  it('uses pbcopy on macOS and passes the text on stdin only', async () => {
    const { clip, runs } = setup({ platform: 'darwin', files: ['/usr/bin/pbcopy'] });
    expect(await clip.copy('hello')).toBe(true);
    expect(runs).toEqual([{ argv: ['/usr/bin/pbcopy'], input: 'hello' }]);
  });
  it('tries wl-copy, then xclip, then xsel on Linux', async () => {
    const a = setup({ files: ['/opt/bin/xsel', '/usr/bin/xclip'] });
    await a.clip.copy('x');
    expect(a.runs[0]?.argv).toEqual(['/usr/bin/xclip', '-selection', 'clipboard']);
    const b = setup({ files: ['/opt/bin/xsel'] });
    await b.clip.copy('x');
    expect(b.runs[0]?.argv).toEqual(['/opt/bin/xsel', '--clipboard', '--input']);
    const c = setup({ files: ['/usr/bin/wl-copy', '/usr/bin/xclip'] });
    await c.clip.copy('x');
    expect(c.runs[0]?.argv).toEqual(['/usr/bin/wl-copy']);
  });
  it('finds clip with PATHEXT on Windows', async () => {
    const { clip, runs } = setup({
      platform: 'win32',
      path: 'C:\\Windows\\System32',
      pathExt: '.COM;.EXE',
      files: ['C:\\Windows\\System32\\clip.EXE'],
    });
    expect(await clip.copy('x')).toBe(true);
    expect(runs[0]?.argv).toEqual(['C:\\Windows\\System32\\clip.EXE']);
  });
  it('skips silently when there is no tool, an unknown platform or no PATH', async () => {
    const none = setup();
    expect(await none.clip.copy('x')).toBe(false);
    expect(none.runs).toEqual([]);
    expect(await setup({ platform: 'plan9' }).clip.copy('x')).toBe(false);
    expect(await setup({ path: undefined, files: ['/usr/bin/xclip'] }).clip.copy('x')).toBe(false);
  });
  it('says false when the tool fails', async () => {
    expect(await setup({ files: ['/usr/bin/xclip'], ok: false }).clip.copy('x')).toBe(false);
  });
});
