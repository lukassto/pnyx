import type { Env, Win } from '../../src/dom/env';
import { createKit, type Kit } from '../../src/speaker/kit/host';
import { fakeClock, type FakeClock } from '../helpers/fakes';

/** A kit on a fresh app root with a fake clock and the keys as strings. */
export function testKit(tips = true): { kit: Kit; clock: FakeClock; env: Env } {
  document.body.replaceChildren();
  const clock = fakeClock();
  const env = {
    win: window as unknown as Win,
    doc: document,
    clock,
    storage: null,
    randomId: () => 'id',
  } satisfies Env;
  const app = document.createElement('div');
  app.className = 'pnx-ui-app';
  document.body.append(app);
  const t = (key: string, v?: Record<string, string | number>) =>
    v ? `${key}:${JSON.stringify(v)}` : key;
  return { kit: createKit(env, t, app, () => tips), clock, env };
}
