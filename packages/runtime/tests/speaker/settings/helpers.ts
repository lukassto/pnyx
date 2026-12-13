import { createSettings } from '../../../src/logic/settings';
import { fill } from '../../../src/messages';
import { en } from '../../../src/messages/en';
import type { Session } from '../../../src/logic/session-types';
import { createOverlays } from '../../../src/speaker/kit/overlay';
import { createPops } from '../../../src/speaker/kit/pop';
import { bindTips } from '../../../src/speaker/kit/tip';
import { createToasts } from '../../../src/speaker/kit/toast';
import { createKit } from '../../../src/speaker/kit/host';
import type { Budget } from '../../../src/speaker/logic/budget';
import { createPrefStore } from '../../../src/speaker/logic/prefs-store';
import { installSettings, type SettingsDeps } from '../../../src/speaker/settings/settings';
import type { Talk } from '../../../src/speaker/talk';
import { emptyActions, prefSetter, type Ui } from '../../../src/speaker/ui';
import type { KeyValueStore, TbData } from '../../../src/types';
import { fakeClock, type FakeClock } from '../../helpers/fakes';

/** A key-value store in memory. */
function memoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

const messages: Readonly<Record<string, string>> = en;

/** English text of a key, with values. */
export const tr = (key: string, v?: Record<string, string | number>): string =>
  fill(messages[key] ?? key, v);

/** A speaker page `Ui` on a fresh app root, with in-memory stores and a fixed two-slide talk. */
export function testUi(): { ui: Ui; clock: FakeClock } {
  document.body.replaceChildren();
  const clock = fakeClock();
  const env = { win: window, doc: document, clock, storage: null, randomId: () => 'id' };
  const app = document.createElement('div');
  app.className = 'pnx-ui-app';
  document.body.append(app);
  const prefs = createPrefStore(null, () => undefined);
  const kit = createKit(env, tr, app, () => true);
  const pops = createPops(kit);
  const tips = bindTips(kit);
  const toast = createToasts(kit);
  const budget: Budget = { sec: [60, 90], src: ['auto', 'set'], start: [0, 60], total: 150 };
  const talk = {
    total: 2,
    idx: () => 0,
    budget: () => budget,
    talkSec: () => 150,
    clock: () => ({
      run: 'ready',
      elapsed: 0,
      slideT: 0,
      spent: [null, null],
      idx: 0,
      budget,
      paceOn: true,
      tolerance: 15,
    }),
  } as unknown as Talk;
  const data = {
    title: 'Deck',
    lang: 'en',
    durationSec: 1200,
    slides: [{ title: 'One' }, { title: 'Two' }],
  } as unknown as TbData;
  const ui: Ui = {
    env,
    doc: document,
    data,
    t: tr,
    kit,
    pops,
    tips,
    toast,
    ovl: createOverlays(kit, () => pops.closeAll()),
    prefs,
    settings: createSettings(memoryStore(), 'deck'),
    session: {} as Session,
    talk,
    recent: { get: () => [], set: () => undefined },
    set: prefSetter(prefs, toast),
    act: emptyActions(),
  };
  return { ui, clock };
}

/** Deps that record what the Layout tab asked for. */
function testDeps(calls: string[] = []): SettingsDeps {
  return {
    openLayouts: () => calls.push('layouts'),
    restorePanels: () => calls.push('restore'),
    barItems: () => ({
      title: { name: 'Deck title', icon: 'file' },
      timer: { name: 'Timer', icon: 'timer' },
      layout: { name: 'Layout', icon: 'layout' },
    }),
  };
}

/** A Ui with the settings installed. */
export function withSettings(calls: string[] = []): { ui: Ui; clock: FakeClock } {
  const r = testUi();
  installSettings(r.ui, testDeps(calls));
  return r;
}

/** The text of the newest toast. */
export const lastToast = (): string =>
  [...document.querySelectorAll('.pnx-ui-toast > span')].at(-1)?.textContent ?? '';

/** The row element of a setting. */
export const row = (id: string): HTMLElement =>
  document.querySelector<HTMLElement>(`.pnx-ui-srowset[data-id="${id}"]`)!;
