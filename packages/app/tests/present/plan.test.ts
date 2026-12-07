import { describe, expect, it } from 'vitest';
import { windowArgv } from '../../src/present/argv';
import { expandPath, installedBrowsers } from '../../src/present/browsers';
import { planWindow } from '../../src/present/plan';
import type { WindowRequest } from '../../src/present/plan';
import { isLocalDeckUrl } from '../../src/present/url';
import { fakeLauncher } from '../../src/testing/window-launcher';

const MAC = {
  chrome: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  edge: '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  brave: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  firefox: '/Applications/Firefox.app/Contents/MacOS/firefox',
  safari: '/Applications/Safari.app',
};
const WIN_ENV = {
  PROGRAMFILES: 'C:\\Program Files',
  'PROGRAMFILES(X86)': 'C:\\Program Files (x86)',
  LOCALAPPDATA: 'C:\\Users\\a\\AppData\\Local',
};
const request = (over: Partial<WindowRequest> = {}): WindowRequest => ({
  browser: 'auto',
  profile: 'temp',
  fullscreen: false,
  ...over,
});
const URL = 'http://127.0.0.1:4173/index.html#token=abc_-9';
const SIZE = { width: 1280, height: 720 };

describe('finding browsers', () => {
  it('finds the macOS app bundles in the order of the config', () => {
    const l = fakeLauncher({ platform: 'darwin', installed: Object.values(MAC) });
    expect(installedBrowsers(l.port).map((b) => b.id)).toEqual([
      'chrome',
      'edge',
      'brave',
      'firefox',
      'safari',
    ]);
  });

  it('looks only for .exe programs on Windows, which Node starts without a shell', () => {
    const l = fakeLauncher({ platform: 'win32', env: WIN_ENV });
    const seen: string[] = [];
    const port = {
      ...l.port,
      find: (candidates: readonly string[]) => {
        seen.push(...candidates);
        return undefined;
      },
    };
    installedBrowsers(port);
    expect(seen.length).toBeGreaterThan(0);
    for (const file of seen) expect(file).toMatch(/\.exe$/i);
  });

  it('starts Safari through open, because it has no program of its own', () => {
    const l = fakeLauncher({ platform: 'darwin', installed: [MAC.safari] });
    expect(installedBrowsers(l.port)[0]).toMatchObject({ id: 'safari', file: '/usr/bin/open' });
  });

  it('expands the install folders of Windows from the environment', () => {
    const exe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    const l = fakeLauncher({ platform: 'win32', installed: [exe], env: WIN_ENV });
    expect(installedBrowsers(l.port)[0]).toMatchObject({ id: 'chrome', file: exe });
  });

  it('drops a candidate whose variable or home folder is missing', () => {
    const l = fakeLauncher({ platform: 'win32', env: {}, home: undefined });
    expect(expandPath('%PROGRAMFILES%\\x.exe', l.port)).toBeUndefined();
    expect(expandPath('~/x', l.port)).toBeUndefined();
    expect(installedBrowsers(l.port)).toEqual([]);
  });

  it('looks for the Linux commands by name and finds the home install of macOS', () => {
    const linux = fakeLauncher({ installed: ['chromium', 'firefox'] });
    expect(installedBrowsers(linux.port).map((b) => b.file)).toEqual(['chromium', 'firefox']);
    const home = '/home/test/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
    const mac = fakeLauncher({ platform: 'darwin', installed: [home] });
    expect(installedBrowsers(mac.port)[0]?.id).toBe('brave');
  });
});

describe('the argument lists', () => {
  const chromium = { kind: 'chromium', url: URL, size: SIZE, appName: 'x' } as const;

  it('Chromium: app window, own profile, size', () => {
    expect(windowArgv({ ...chromium, fullscreen: false, profileDir: '/tmp/p' })).toEqual([
      `--app=${URL}`,
      '--user-data-dir=/tmp/p',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-features=Translate',
      '--window-size=1280,720',
    ]);
  });

  it('Chromium: fullscreen replaces the size, position is added', () => {
    expect(
      windowArgv({
        ...chromium,
        fullscreen: true,
        position: { x: 1920, y: -10 },
        profileDir: '/tmp/p',
      }),
    ).toEqual([
      `--app=${URL}`,
      '--user-data-dir=/tmp/p',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-features=Translate',
      '--start-fullscreen',
      '--window-position=1920,-10',
    ]);
  });

  it('Chromium without a profile adds no profile flags', () => {
    expect(windowArgv({ ...chromium, fullscreen: false })).toEqual([
      `--app=${URL}`,
      '--window-size=1280,720',
    ]);
  });

  it('Firefox: normal window or kiosk, with an own profile when given', () => {
    const firefox = { kind: 'firefox', url: URL, size: SIZE, appName: 'x' } as const;
    expect(windowArgv({ ...firefox, fullscreen: false, profileDir: '/tmp/p' })).toEqual([
      '-no-remote',
      '-profile',
      '/tmp/p',
      '-new-window',
      URL,
    ]);
    expect(windowArgv({ ...firefox, fullscreen: true })).toEqual(['-kiosk', URL]);
  });

  it('Safari: open -a by name', () => {
    expect(
      windowArgv({ kind: 'safari', url: URL, size: SIZE, fullscreen: true, appName: 'Safari' }),
    ).toEqual(['-a', 'Safari', URL]);
  });

  it('never holds a space-separated flag, so no argument needs a shell', () => {
    const args = windowArgv({ ...chromium, fullscreen: false, profileDir: '/tmp/p' });
    for (const a of args) expect(a).not.toMatch(/\s/);
  });
});

describe('the deck URL check', () => {
  it('accepts the URLs the server prints and nothing else', () => {
    for (const ok of [URL, 'http://localhost:4173/index.html', 'http://[::1]:4173/index.html'])
      expect(isLocalDeckUrl(ok)).toBe(true);
    for (const bad of [
      'https://127.0.0.1:4173/index.html',
      'http://example.com:4173/index.html',
      'http://127.0.0.1:4173/index.html#token=a b',
      'http://127.0.0.1:4173/index.html --no-sandbox',
      'http://127.0.0.1/index.html',
      'http://127.0.0.1.evil.com:4173/',
      'file:///etc/passwd',
      '--app=x',
    ])
      expect(isLocalDeckUrl(bad), bad).toBe(false);
  });
});

describe('choosing the browser', () => {
  const mac = (installed: string[]) => fakeLauncher({ platform: 'darwin', installed }).port;

  it('auto takes Chrome first and says it is an app window', () => {
    const plan = planWindow(mac(Object.values(MAC)), request(), true);
    expect(plan.ok && plan.value.browser?.id).toBe('chrome');
    expect(plan.ok && plan.value.lines[0]).toBe(
      'Deck window: Google Chrome as an app window, without tabs or address bar.',
    );
    expect(plan.ok && plan.value.ownProfile).toBe(true);
  });

  it('auto goes on to Edge and Brave when Chrome is missing', () => {
    const edge = planWindow(mac([MAC.edge, MAC.brave]), request(), true);
    expect(edge.ok && edge.value.browser?.id).toBe('edge');
    const brave = planWindow(mac([MAC.brave, MAC.firefox]), request(), true);
    expect(brave.ok && brave.value.browser?.id).toBe('brave');
  });

  it('auto degrades to Firefox with one explaining line', () => {
    const plan = planWindow(mac([MAC.firefox, MAC.safari]), request(), true);
    expect(plan.ok && plan.value.browser?.id).toBe('firefox');
    expect(plan.ok && plan.value.lines[0]).toBe(
      'Deck window: Firefox has no app window mode, so it opens a normal window (Chrome, Edge and Brave were not found). Use --browser chrome, edge or brave for an app window.',
    );
  });

  it('auto degrades to Safari, then to the default browser', () => {
    const safari = planWindow(mac([MAC.safari]), request({ fullscreen: true }), true);
    expect(safari.ok && safari.value.browser?.id).toBe('safari');
    expect(safari.ok && safari.value.ownProfile).toBe(false);
    expect(safari.ok && safari.value.lines.join('\n')).toContain('Ctrl+Cmd+F');
    const none = planWindow(mac([]), request(), true);
    expect(none.ok && none.value.browser).toBeUndefined();
    expect(none.ok && none.value.lines[0]).toContain('(no known browser was found)');
  });

  it('fails when nothing can open a window at all', () => {
    const plan = planWindow(undefined, request(), false);
    expect(!plan.ok && plan.error[0]?.code).toBe('E_CLI_OPEN_FAILED');
  });

  it('a named browser that is missing is an error, not a silent fallback', () => {
    const plan = planWindow(mac([MAC.firefox]), request({ browser: 'chrome' }), true);
    expect(!plan.ok && plan.error[0]?.code).toBe('E_CLI_PRESENT_NO_BROWSER');
  });

  it('default uses the system opener without looking for browsers', () => {
    const plan = planWindow(mac(Object.values(MAC)), request({ browser: 'default' }), true);
    expect(plan.ok && plan.value.browser).toBeUndefined();
    expect(plan.ok && plan.value.lines.at(-1)).toContain('does not stop pnyx');
  });

  it('Firefox with --fullscreen says kiosk, and Safari ignores position and size', () => {
    const kiosk = planWindow(
      mac([MAC.firefox]),
      request({ browser: 'firefox', fullscreen: true }),
      true,
    );
    expect(kiosk.ok && kiosk.value.lines[0]).toContain('kiosk mode');
    const safari = planWindow(
      mac([MAC.safari]),
      request({ browser: 'safari', position: { x: 1, y: 2 }, size: SIZE }),
      true,
    );
    expect(safari.ok && safari.value.lines[1]).toBe(
      '--position, --size not supported by Safari, ignored.',
    );
  });

  it('profile none warns that flags may be ignored and that close is not detected', () => {
    const plan = planWindow(mac([MAC.chrome]), request({ profile: 'none' }), true);
    expect(plan.ok && plan.value.ownProfile).toBe(false);
    expect(plan.ok && plan.value.lines.length).toBe(3);
  });

  it('--browser-path needs a named browser and a full path to a program', () => {
    const l = fakeLauncher({ installed: ['/opt/chrome/chrome'] });
    const code = (r: ReturnType<typeof planWindow>): string | undefined =>
      r.ok ? undefined : r.error[0]?.code;
    const auto = planWindow(l.port, request({ browserPath: '/opt/chrome/chrome' }), true);
    expect(code(auto)).toBe('E_CLI_PRESENT_BROWSER_PATH');
    const relative = planWindow(
      l.port,
      request({ browser: 'chrome', browserPath: 'chrome' }),
      true,
    );
    expect(code(relative)).toBe('E_CLI_PRESENT_BROWSER_PATH');
    const gone = planWindow(l.port, request({ browser: 'chrome', browserPath: '/opt/x' }), true);
    expect(code(gone)).toBe('E_CLI_PRESENT_BROWSER_PATH');
    const safari = planWindow(
      l.port,
      request({ browser: 'safari', browserPath: '/opt/chrome/chrome' }),
      true,
    );
    expect(code(safari)).toBe('E_CLI_PRESENT_BROWSER_PATH');
    const fine = planWindow(
      l.port,
      request({ browser: 'brave', browserPath: '/opt/chrome/chrome' }),
      true,
    );
    expect(fine.ok && fine.value.browser).toMatchObject({
      id: 'brave',
      file: '/opt/chrome/chrome',
    });
  });

  it('chooses on Windows and Linux from their own install places', () => {
    const exe = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
    const win = fakeLauncher({ platform: 'win32', installed: [exe], env: WIN_ENV });
    const w = planWindow(win.port, request(), true);
    expect(w.ok && w.value.browser).toMatchObject({ id: 'edge', file: exe });
    const linux = fakeLauncher({ installed: ['brave-browser'] });
    const l = planWindow(linux.port, request(), true);
    expect(l.ok && l.value.browser).toMatchObject({ id: 'brave', file: 'brave-browser' });
  });
});
