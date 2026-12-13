import { describe, expect, it } from 'vitest';
import { userDirs } from '../../src/config/user-dirs';

describe('user directories', () => {
  const env = (vars: Record<string, string>) => (n: string) => vars[n];
  it('follows XDG on Linux and macOS and falls back to ~/.config and ~/.local/state', () => {
    expect(userDirs({ env: env({}), platform: 'linux', home: '/home/a' })).toEqual({
      config: '/home/a/.config/pnyx',
      state: '/home/a/.local/state/pnyx',
      templates: '/home/a/.config/pnyx/templates',
      presenterLayouts: '/home/a/.config/pnyx/presenter-layouts',
    });
    const xdg = userDirs({
      env: env({ XDG_CONFIG_HOME: '/x/cfg', XDG_STATE_HOME: '/x/st' }),
      platform: 'darwin',
      home: '/Users/a',
    });
    expect(xdg).toMatchObject({
      templates: '/x/cfg/pnyx/templates',
      presenterLayouts: '/x/cfg/pnyx/presenter-layouts',
      state: '/x/st/pnyx',
    });
  });
  it('ignores a relative XDG value, as the spec says', () => {
    expect(
      userDirs({ env: env({ XDG_CONFIG_HOME: 'rel' }), platform: 'linux', home: '/h' }).config,
    ).toBe('/h/.config/pnyx');
  });
  it('uses %APPDATA% and %LOCALAPPDATA% on Windows', () => {
    const win = userDirs({
      env: env({
        APPDATA: 'C:\\Users\\a\\AppData\\Roaming',
        LOCALAPPDATA: 'C:\\Users\\a\\AppData\\Local',
      }),
      platform: 'win32',
      home: 'C:\\Users\\a',
    });
    expect(win.templates).toBe('C:\\Users\\a\\AppData\\Roaming\\pnyx\\templates');
    expect(win.state).toBe('C:\\Users\\a\\AppData\\Local\\pnyx');
  });
  it('has no folder without a home and without variables', () => {
    expect(userDirs({ env: env({}), platform: 'linux', home: undefined }).config).toBeUndefined();
  });
});
