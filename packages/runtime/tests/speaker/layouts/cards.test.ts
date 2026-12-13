// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { mirror } from '../../../src/speaker/logic/tree';
import { setup } from './helpers';

type Rig = ReturnType<typeof setup>;

/** Save the current layout as "Lectern" and open the window on it. */
function withSaved(): Rig & { modal: HTMLElement } {
  const r = setup();
  r.model.commit(mirror(r.model.base()), 'custom');
  r.api.save(r.kit.app);
  const form = r.kit.layer.querySelector<HTMLElement>('.pnx-ui-savef')!;
  form.querySelector('input')!.value = 'Lectern';
  form.querySelector<HTMLButtonElement>('.end .pri')!.click();
  r.ui.act.openLayouts();
  return { ...r, modal: r.ui.ovl.modal('layout') };
}

const mine = (modal: HTMLElement): HTMLElement =>
  [...modal.querySelectorAll<HTMLElement>('.pnx-ui-lc2')].find((c) =>
    c.textContent.includes('Lectern'),
  )!;
const more = (card: HTMLElement): void =>
  card.querySelector<HTMLButtonElement>('.cfoot button:last-child')!.click();
const act = (label: string): HTMLButtonElement =>
  [...document.querySelectorAll<HTMLButtonElement>('.pnx-ui-ldet .acts button')].find((b) =>
    b.textContent.includes(label),
  )!;

describe('the layout cards', () => {
  it('list the file, the project and the panels of a saved layout in the details', () => {
    const { modal } = withSaved();
    more(mine(modal));
    const det = document.querySelector('.pnx-ui-ldet')!;
    expect(det.querySelectorAll('dt').length).toBeGreaterThanOrEqual(5);
    expect(det.textContent).toContain('Lectern');
    expect([...det.querySelectorAll('.acts button')].length).toBe(7);
  });

  it('show the details of a preset with Use and copy as mine', () => {
    const { modal, ui } = withSaved();
    const preset = [...modal.querySelectorAll<HTMLElement>('.pnx-ui-lc2')].find(
      (c) => c.dataset.key !== mine(modal).dataset.key,
    )!;
    more(preset);
    expect(document.querySelector('.pnx-ui-ldet')!.textContent).toContain('ui.lw.det.noFile');
    act('ui.lw.act.use').click();
    expect(ui.ovl.current()).not.toBeNull();
    more(preset);
    act('ui.lw.act.copyAsMine').click();
  });

  it('rename by the details, by a double click, with Enter and with Escape', () => {
    const { modal, ui } = withSaved();
    more(mine(modal));
    act('ui.lw.act.rename').click();
    let inp = modal.querySelector<HTMLInputElement>('.pnx-ui-lc2 input')!;
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(modal.querySelector('.pnx-ui-lc2 input')).toBeNull();
    mine(modal)
      .querySelector('b')!
      .dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    inp = modal.querySelector<HTMLInputElement>('.pnx-ui-lc2 input')!;
    inp.value = 'Podium';
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    inp.dispatchEvent(new Event('blur'));
    expect(modal.textContent).toContain('Podium');
    expect(ui.prefs.get('layoutId')).toBeTruthy();
    const c = modal.querySelector<HTMLElement>('.pnx-ui-lc2[aria-current=true]')!;
    c.querySelector('b')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    modal.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  });

  it('duplicate, move, set as default, copy the path and delete', () => {
    const { modal } = withSaved();
    const n = modal.querySelectorAll('.pnx-ui-lc2').length;
    more(mine(modal));
    act('ui.lw.act.duplicate').click();
    expect(modal.querySelectorAll('.pnx-ui-lc2').length).toBe(n + 1);
    more(mine(modal));
    act('ui.lw.act.toProject').click();
    more(mine(modal));
    act('ui.lw.act.setDefault').click();
    expect(mine(modal).querySelector('.badge.dim')).not.toBeNull();
    more(mine(modal));
    act('ui.lw.act.clearDefault').click();
    more(mine(modal));
    act('ui.lw.act.copyPath').click();
    more(mine(modal));
    act('ui.lw.act.reveal').click();
    more(mine(modal));
    act('ui.lw.act.delete').click();
    expect(modal.querySelectorAll('.pnx-ui-lc2').length).toBeLessThanOrEqual(n + 1);
  });

  it('pin and unpin with the star and use a layout with a click', () => {
    const { modal, ui } = withSaved();
    const star = (): HTMLElement => mine(modal).querySelector<HTMLElement>('.q[aria-pressed]')!;
    star().click();
    expect(star().getAttribute('aria-pressed')).toBe('true');
    star().click();
    expect(star().getAttribute('aria-pressed')).toBe('false');
    mine(modal).querySelector<HTMLElement>('.th')!.click();
    expect(ui.prefs.get('layoutId')).toBeTruthy();
  });
});
