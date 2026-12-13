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
import { fakeFiles } from '../../helpers/layout-files';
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
  it('saves to files under the dev server and offers to move browser layouts there', async () => {
    const { ui, api, model, kit } = setup();
    model.commit(mirror(model.base()), 'custom');
    api.save(kit.app);
    const form = kit.layer.querySelector<HTMLElement>('.pnx-ui-savef')!;
    form.querySelector('input')!.value = 'Lectern';
    form.querySelector<HTMLButtonElement>('.end .pri')!.click();
    const tree = { v: 1, root: { area: ['current', 'notes'], tabs: true } };
    const srv = fakeFiles({ user: { 'room.pnyx': { name: 'Room', id: 'r1', tree } } });
    api.useFiles(srv.files);
    const settle = async () => {
      for (let i = 0; i < 30; i++) await Promise.resolve();
    };
    await settle();
    // The browser layout is offered, the file layout is listed, the page keeps its layout.
    expect(kit.toastsEl.textContent).toContain('ui.lw.files.pending');
    ui.act.openLayouts();
    const modal = ui.ovl.modal('layout');
    expect(modal.querySelector('.pnx-ui-lw-files')).not.toBeNull();
    expect(modal.textContent).toContain('Room');
    modal.querySelector<HTMLButtonElement>('.pnx-ui-lw-files .pri')!.click();
    await settle();
    expect([...srv.dirs.user.keys()].sort()).toEqual(['lectern.pnyx', 'room.pnyx']);
    expect(modal.querySelector('.pnx-ui-lw-files')).toBeNull();
    expect(layoutName(ui)).toBe('Lectern');
    // Saving over writes the file again, not the browser storage.
    model.commit(mirror(model.base()), 'custom');
    api.save(kit.app);
    await settle();
    expect(srv.log.at(-1)).toMatchObject({ op: 'write', file: 'lectern.pnyx', replace: true });
    api.stop();
  });
});
