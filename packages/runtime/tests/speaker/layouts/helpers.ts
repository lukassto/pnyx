import { createSettings } from '../../../src/logic/settings';
import { installLayouts } from '../../../src/speaker/layouts/install';
import { createOverlays } from '../../../src/speaker/kit/overlay';
import { createPops } from '../../../src/speaker/kit/pop';
import { bindTips } from '../../../src/speaker/kit/tip';
import { createToasts } from '../../../src/speaker/kit/toast';
import { createPrefStore } from '../../../src/speaker/logic/prefs-store';
import { type Ui, emptyActions, prefSetter } from '../../../src/speaker/ui';
import { createLayoutModel } from '../../../src/speaker/work/model';
import { memoryStorage } from '../../helpers/fakes';
import { testKit } from '../kit-helpers';

/** A layouts install on a fresh kit with in-memory preferences. */
export function setup() {
  const { kit, env } = testKit();
  const storage = memoryStorage();
  const prefs = createPrefStore(storage, () => undefined);
  const settings = createSettings(storage, 'deck-a');
  const pops = createPops(kit);
  const toast = createToasts(kit);
  const ovl = createOverlays(kit, () => pops.closeAll());
  const ui = {
    env,
    doc: env.doc,
    data: { deckId: 'deck-a', title: 'Quarterly review' },
    t: kit.t,
    kit,
    pops,
    tips: bindTips(kit),
    toast,
    ovl,
    prefs,
    settings,
    set: prefSetter(prefs, toast),
    act: emptyActions(),
  } as unknown as Ui;
  const model = createLayoutModel(ui);
  const api = installLayouts(ui, { model, view: { fullscreen: () => undefined } });
  return { ui, api, model, kit };
}
