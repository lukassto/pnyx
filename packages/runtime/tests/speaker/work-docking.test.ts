// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { key, fixRect, ptr } from '../helpers/page';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { useWidePage } from './wide-page';

const toastText = (): string => $('.pnx-ui-toasts').textContent;
const grip = (id: string): HTMLElement =>
  $(`.pnx-ui-panel .grip[data-grip="${id}"], .pnx-ui-atabs [data-grip="${id}"]`);

/** Make the work area 1000 x 500 and point the hit test at one element. */
function aim(target: () => Element | null): void {
  fixRect($('.pnx-ui-work'), { left: 0, top: 0, width: 1000, height: 500 });
  document.elementsFromPoint = () => {
    const t = target();
    return t ? [t] : [];
  };
}

describe('docking panels by their grip', () => {
  useNotesPage();
  useWidePage();
  afterEach(() => {
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('drops a panel on the page edge and says where it went', () => {
    boot();
    aim(() => null);
    ptr(grip('notes'), 'pointerdown', 300, 200);
    ptr(document.body, 'pointermove', 302, 200);
    expect(document.querySelector('.pnx-ui-dghost')).toBeNull();
    ptr(document.body, 'pointermove', 400, 200);
    expect(document.querySelector('.pnx-ui-dghost')).not.toBeNull();
    ptr(document.body, 'pointermove', 400, 5);
    expect($('.pnx-ui-dz').dataset.z).toBe('page-top');
    expect($('.pnx-ui-dz').textContent).toBe(en['ui.dock.pageEdge']);
    ptr(document.body, 'pointermove', 5, 200);
    expect($('.pnx-ui-dz').dataset.z).toBe('page-left');
    ptr(document.body, 'pointermove', 995, 200);
    ptr(document.body, 'pointermove', 400, 497);
    expect($('.pnx-ui-dz').dataset.z).toBe('page-bottom');
    ptr(document.body, 'pointermove', 5, 200);
    ptr(document.body, 'pointerup', 5, 200);
    expect(document.querySelector('.pnx-ui-dghost')).toBeNull();
    expect(toastText()).toContain('Moved');
  });

  it('hides the drop zone away from every area and drops nothing there', () => {
    boot();
    aim(() => null);
    ptr(grip('notes'), 'pointerdown', 300, 200);
    ptr(document.body, 'pointermove', 400, 200);
    expect($('.pnx-ui-dz').style.opacity).toBe('0');
    ptr(document.body, 'pointerup', 400, 200);
    expect(document.querySelector('.pnx-ui-dz')).toBeNull();
  });

  it('docks beside another area, in its middle and by an edge', () => {
    boot();
    const area = $$('.pnx-ui-area').find((a) => a.querySelector('.pnx-ui-panel.cur'))!;
    aim(() => area);
    fixRect(area, { left: 100, top: 100, width: 400, height: 300 });
    ptr(grip('notes'), 'pointerdown', 300, 200);
    ptr(document.body, 'pointermove', 300, 250);
    expect($('.pnx-ui-dz').dataset.z).toBe('center');
    expect($('.pnx-ui-dz').textContent).toBe(en['ui.dock.stack']);
    ptr(document.body, 'pointermove', 110, 250);
    expect($('.pnx-ui-dz').dataset.z).toBe('left');
    ptr(document.body, 'pointermove', 490, 250);
    expect($('.pnx-ui-dz').dataset.z).toBe('right');
    ptr(document.body, 'pointermove', 300, 105);
    expect($('.pnx-ui-dz').dataset.z).toBe('top');
    ptr(document.body, 'pointermove', 300, 395);
    expect($('.pnx-ui-dz').dataset.z).toBe('bottom');
    ptr(document.body, 'pointermove', 110, 250);
    ptr(document.body, 'pointerup', 110, 250);
    expect(toastText()).toContain('Moved');
  });

  it('stacks a panel into an area and then reorders tabs', () => {
    boot();
    const area = $$('.pnx-ui-area').find((a) => a.querySelector('.pnx-ui-panel.cur'))!;
    aim(() => area);
    fixRect(area, { left: 100, top: 100, width: 400, height: 300 });
    ptr(grip('notes'), 'pointerdown', 300, 200);
    ptr(document.body, 'pointermove', 300, 250);
    ptr(document.body, 'pointerup', 300, 250);
    expect(toastText()).toContain('stack');
    const tabs = $('.pnx-ui-atabs');
    const ts = $$('.pnx-ui-atabs .t');
    ts.forEach((t, i) => fixRect(t, { left: i * 100, top: 100, width: 100, height: 30 }));
    fixRect(tabs, { left: 0, top: 100, width: 300, height: 30 });
    aim(() => tabs);
    ptr(ts[0]!, 'pointerdown', 50, 115);
    ptr(document.body, 'pointermove', 60, 115);
    expect($('.pnx-ui-dz').dataset.z).toBe('tabs');
    ptr(document.body, 'pointermove', 290, 115);
    ptr(document.body, 'pointermove', 140, 115);
    ptr(document.body, 'pointerup', 140, 115);
    expect(toastText()).toContain('tab');
  });

  it('cancels with Escape, ignores buttons and the flat page', () => {
    boot();
    aim(() => null);
    ptr(grip('notes'), 'pointerdown', 300, 200);
    ptr(document.body, 'pointermove', 400, 200);
    key('x');
    expect(document.querySelector('.pnx-ui-dghost')).not.toBeNull();
    key('Escape');
    expect(document.querySelector('.pnx-ui-dghost')).toBeNull();
    ptr(document.body, 'pointerup', 400, 200);
    key('Escape');
    ptr($('.pnx-ui-panel.notes [data-act=min]'), 'pointerdown', 300, 200);
    ptr(document.body, 'pointermove', 400, 200);
    expect(document.querySelector('.pnx-ui-dghost')).toBeNull();
    ptr($('.pnx-ui-panel.notes .ph'), 'pointerdown', 300, 200, { button: 2 });
    ptr($('.pnx-ui-panel.notes .ph'), 'pointerdown', 300, 200);
    ptr(document.body, 'pointermove', 400, 200);
    expect(document.querySelector('.pnx-ui-dghost')).not.toBeNull();
    ptr(document.body, 'pointerup', 400, 200);
    ptr(document.body, 'pointermove', 500, 200);
    ptr(document.body, 'pointerup', 500, 200);
  });
});
