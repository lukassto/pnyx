// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from './env';

interface WakeNav {
  wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> };
}

/**
 * Keep the screen awake where the Screen Wake Lock API exists. The browser drops the lock when
 * the tab is hidden, so it is requested again when the tab becomes visible. Resolves to false
 * when the API is missing or the request is refused.
 */
export async function keepAwake(env: Env): Promise<boolean> {
  const nav = env.win.navigator as unknown as WakeNav;
  if (!nav.wakeLock) return false;
  try {
    await nav.wakeLock.request('screen');
  } catch {
    return false;
  }
  env.doc.addEventListener('visibilitychange', () => {
    if (env.doc.visibilityState === 'visible')
      nav.wakeLock?.request('screen').catch(() => undefined);
  });
  return true;
}

export async function toggleFullscreen(env: Env): Promise<boolean> {
  const { doc } = env;
  try {
    if (doc.fullscreenElement) await doc.exitFullscreen();
    else await doc.documentElement.requestFullscreen();
    return true;
  } catch {
    return false;
  }
}
