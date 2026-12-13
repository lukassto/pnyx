// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fixRect, ptr } from '../helpers/page';
import { $, boot, useNotesPage } from '../helpers/presenter-page';
import { useWidePage } from './wide-page';

const grip = (): HTMLElement => $('[data-dockgrip]');

describe('dragging the toolbar', () => {
  useNotesPage();
  useWidePage();

  it('snaps the toolbar to the nearest edge of the slide panel', () => {
    boot();
    const panel = $('.pnx-ui-panel.cur');
    fixRect(panel, { left: 0, top: 0, width: 1000, height: 600 });
    fixRect($('.pnx-ui-dock'), { left: 400, top: 540, width: 200, height: 40 });
    ptr(grip(), 'pointerdown', 410, 550);
    expect($('.pnx-ui-dock').classList.contains('dragging')).toBe(true);
    expect(document.querySelectorAll('.pnx-ui-edge')).toHaveLength(4);
    ptr(document.body, 'pointermove', 20, 300);
    expect($('.pnx-ui-edge[data-e=left]').hasAttribute('data-on')).toBe(true);
    ptr(document.body, 'pointerup', 20, 300);
    expect(document.querySelectorAll('.pnx-ui-edge')).toHaveLength(0);
    expect($('.pnx-ui-dock').dataset.pos).toBe('left');
    expect($('.pnx-ui-toasts').textContent).toContain('left');
  });

  it('moves to each of the other edges and ignores presses off the grip', () => {
    boot();
    const panel = $('.pnx-ui-panel.cur');
    fixRect(panel, { left: 0, top: 0, width: 1000, height: 600 });
    fixRect($('.pnx-ui-dock'), { left: 400, top: 540, width: 200, height: 40 });
    ptr($('.pnx-ui-dock'), 'pointerdown', 410, 550);
    ptr(document.body, 'pointermove', 20, 300);
    expect($('.pnx-ui-dock').classList.contains('dragging')).toBe(false);
    ptr(grip(), 'pointerdown', 410, 550, { button: 2 });
    expect($('.pnx-ui-dock').classList.contains('dragging')).toBe(false);
    for (const [x, y, edge] of [
      [500, 5, 'top'],
      [990, 300, 'right'],
      [500, 595, 'bottom'],
    ] as const) {
      ptr(grip(), 'pointerdown', 410, 550);
      ptr(document.body, 'pointermove', x, y);
      ptr(document.body, 'pointerup', x, y);
      expect($('.pnx-ui-dock').dataset.pos).toBe(edge);
    }
    ptr(document.body, 'pointerup', 0, 0);
    ptr(document.body, 'pointermove', 0, 0);
  });
});
