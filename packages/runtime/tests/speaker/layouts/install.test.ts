// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createSettings } from '../../../src/logic/settings';
import { installLayouts } from '../../../src/speaker/layouts/install';
import { layoutDirty, layoutName } from '../../../src/speaker/layouts/names';
import { createOverlays } from '../../../src/speaker/kit/overlay';
import { createPops } from '../../../src/speaker/kit/pop';
import { bindTips } from '../../../src/speaker/kit/tip';
import { createToasts } from '../../../src/speaker/kit/toast';
import { createPrefStore } from '../../../src/speaker/logic/prefs-store';
import { mirror } from '../../../src/speaker/logic/tree';
import { type Ui, emptyActions, prefSetter } from '../../../src/speaker/ui';
import { createLayoutModel } from '../../../src/speaker/work/model';
import { memoryStorage } from '../../helpers/fakes';
import { testKit } from '../kit-helpers';

function setup() {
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

describe('the layouts install', () => {
  it('opens the switcher and the window, and saves a changed preset through Save as', () => {
    const { ui, api, model, kit } = setup();
    expect(layoutName(ui)).toBe('ui.preset.notes-first.name');
    ui.act.layoutSwitcher(kit.app);
    expect(kit.layer.querySelectorAll('.pnx-ui-lsw .lrow2').length).toBeGreaterThan(10);
    ui.pops.closeAll();
    model.commit(mirror(model.base()), 'custom');
    expect(layoutDirty(ui)).toBe(true);
    expect(api.isDirty()).toBe(true);
    api.save(kit.app);
    const form = kit.layer.querySelector<HTMLElement>('.pnx-ui-savef')!;
    form.querySelector('input')!.value = 'Lectern';
    form.querySelector<HTMLButtonElement>('.end .pri')!.click();
    expect(layoutName(ui)).toBe('Lectern');
    expect(layoutDirty(ui)).toBe(false);
    ui.act.openLayouts();
    const modal = ui.ovl.modal('layout');
    expect(modal.querySelectorAll('.pnx-ui-lc2').length).toBe(12);
    expect(modal.querySelector('.pnx-ui-lc2[aria-current=true] .badge')).not.toBeNull();
    modal.querySelectorAll<HTMLButtonElement>('.pnx-ui-navb')[1]!.click();
    expect(modal.querySelectorAll('.pnx-ui-prow').length).toBe(5);
    modal.querySelectorAll<HTMLButtonElement>('.pnx-ui-navb')[2]!.click();
    expect(modal.querySelectorAll('.pnx-ui-vrow').length).toBe(1);
    api.stop();
  });
});
