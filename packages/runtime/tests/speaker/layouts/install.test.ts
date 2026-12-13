// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { layoutDirty, layoutName } from '../../../src/speaker/layouts/names';
import { mirror } from '../../../src/speaker/logic/tree';
import { fakeFiles } from '../../helpers/layout-files';
import { setup } from './helpers';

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
  it('shows the preview of a row only while the switcher is open', () => {
    const { ui, api, kit } = setup();
    ui.act.layoutSwitcher(kit.app);
    const row = kit.layer.querySelectorAll<HTMLElement>('.pnx-ui-lsw .lrow2')[2]!;
    row.dispatchEvent(new MouseEvent('mouseenter'));
    expect(kit.layer.querySelector('.pnx-ui-lprev')).not.toBeNull();
    row.click();
    expect(kit.layer.querySelector('.pnx-ui-lprev')).toBeNull();
    row.dispatchEvent(new MouseEvent('mouseenter'));
    expect(kit.layer.querySelector('.pnx-ui-lprev')).toBeNull();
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
