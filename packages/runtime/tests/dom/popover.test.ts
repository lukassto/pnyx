// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { createPopoverHost } from '../../src/notes/popover';
import type { PopoverHost } from '../../src/notes/popover';
import { makeEnv } from '../helpers/page';

const key = (el: Element, k: string): KeyboardEvent => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};

let host: PopoverHost;
const doc = () => document;

function menu(label: string, items = ['One', 'Two', 'Three'], onOpen?: () => void) {
  const trigger = doc().createElement('button');
  trigger.textContent = label;
  const panel = doc().createElement('div');
  for (const t of items) {
    const b = doc().createElement('button');
    b.setAttribute('role', 'menuitem');
    b.textContent = t;
    panel.append(b);
  }
  const pop = host.make({ trigger, panel, role: 'menu', label, ...(onOpen ? { onOpen } : {}) });
  doc().body.append(pop.root);
  return pop;
}

function dialog(label: string) {
  const trigger = doc().createElement('button');
  const panel = doc().createElement('div');
  panel.innerHTML = '<input id="first"><button id="second">Go</button>';
  const pop = host.make({ trigger, panel, role: 'dialog', label });
  doc().body.append(pop.root);
  return pop;
}

beforeEach(() => {
  host = createPopoverHost(makeEnv('<div></div>'));
});

describe('wiring', () => {
  it('starts closed with the ARIA attributes of the menu button pattern', () => {
    const p = menu('Tools');
    expect(p.panel.hidden).toBe(true);
    expect(p.isOpen()).toBe(false);
    expect(p.trigger.getAttribute('aria-expanded')).toBe('false');
    expect(p.trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(p.trigger.getAttribute('aria-controls')).toBe(p.panel.id);
    expect(p.panel.getAttribute('role')).toBe('menu');
    expect(p.panel.getAttribute('aria-label')).toBe('Tools');
  });
  it('gives each panel its own id', () => {
    expect(menu('A').panel.id).not.toBe(menu('B').panel.id);
  });
});

describe('opening and closing', () => {
  it('toggles on a click of the trigger, fills the panel first and focuses the first item', () => {
    let fills = 0;
    const p = menu('Tools', undefined, () => {
      fills++;
    });
    p.trigger.click();
    expect(p.isOpen()).toBe(true);
    expect(fills).toBe(1);
    expect(p.trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.textContent).toBe('One');
    p.trigger.click();
    expect(p.isOpen()).toBe(false);
    expect(document.activeElement).toBe(p.trigger);
  });
  it('focuses the first focusable control of a dialog', () => {
    const p = dialog('Details');
    p.open();
    expect(document.activeElement?.id).toBe('first');
  });
  it('opens an empty menu without a focus target', () => {
    const p = menu('Empty', []);
    p.open();
    expect(p.isOpen()).toBe(true);
  });
  it('close does nothing for a closed panel and restores focus only when asked', () => {
    const p = menu('Tools');
    p.close(true);
    expect(document.activeElement).not.toBe(p.trigger);
    p.open();
    p.close();
    expect(p.isOpen()).toBe(false);
    expect(document.activeElement).not.toBe(p.trigger);
    p.open();
    p.close(true);
    expect(document.activeElement).toBe(p.trigger);
  });
  it('keeps only one popover open', () => {
    const a = menu('A');
    const b = dialog('B');
    a.open();
    b.open();
    expect(a.isOpen()).toBe(false);
    expect(b.isOpen()).toBe(true);
  });
});

describe('Escape and closeTop', () => {
  it('Escape closes the panel, returns focus and stops the key from reaching the page', () => {
    const p = menu('Tools');
    p.open();
    let seen = false;
    window.addEventListener('keydown', () => void (seen = true), { once: true });
    key(document.activeElement!, 'Escape');
    expect(p.isOpen()).toBe(false);
    expect(document.activeElement).toBe(p.trigger);
    expect(seen).toBe(false);
  });
  it('Escape on a closed popover is left for the page', () => {
    const p = menu('Tools');
    let seen = false;
    window.addEventListener('keydown', () => void (seen = true), { once: true });
    key(p.trigger, 'Escape');
    expect(seen).toBe(true);
  });
  it('closeTop closes the newest open popover and says whether there was one', () => {
    const p = menu('Tools');
    expect(host.closeTop()).toBe(false);
    p.open();
    expect(host.closeTop()).toBe(true);
    expect(p.isOpen()).toBe(false);
    expect(document.activeElement).toBe(p.trigger);
    expect(host.closeTop()).toBe(false);
  });
});

describe('arrow keys', () => {
  it('moves through menu items and wraps in both directions', () => {
    const p = menu('Tools');
    p.open();
    const active = () => document.activeElement?.textContent;
    key(document.activeElement!, 'ArrowDown');
    expect(active()).toBe('Two');
    key(document.activeElement!, 'ArrowDown');
    key(document.activeElement!, 'ArrowDown');
    expect(active()).toBe('One');
    key(document.activeElement!, 'ArrowUp');
    expect(active()).toBe('Three');
    key(document.activeElement!, 'ArrowUp');
    expect(active()).toBe('Two');
  });
  it('prevents the page from scrolling on the arrows', () => {
    const p = menu('Tools');
    p.open();
    expect(key(document.activeElement!, 'ArrowDown').defaultPrevented).toBe(true);
  });
  it('opens a closed menu with ArrowDown on its trigger', () => {
    const p = menu('Tools');
    p.trigger.focus();
    key(p.trigger, 'ArrowDown');
    expect(p.isOpen()).toBe(true);
  });
  it('ignores ArrowUp on a closed trigger, other keys and ArrowDown on a dialog', () => {
    const m = menu('Tools');
    key(m.trigger, 'ArrowUp');
    key(m.trigger, 'a');
    expect(m.isOpen()).toBe(false);
    const d = dialog('Details');
    key(d.trigger, 'ArrowDown');
    expect(d.isOpen()).toBe(false);
    d.open();
    key(document.activeElement!, 'ArrowDown');
    expect(document.activeElement?.id).toBe('first');
  });
});

describe('leaving the panel', () => {
  it('closes when focus moves outside, and stays open when it moves inside', () => {
    const p = menu('Tools');
    const outside = doc().createElement('button');
    doc().body.append(outside);
    p.open();
    const inside = p.panel.querySelectorAll('button')[1]!;
    p.root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: inside }));
    expect(p.isOpen()).toBe(true);
    p.root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(p.isOpen()).toBe(true);
    p.root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
    expect(p.isOpen()).toBe(false);
  });
  it('closes on a pointer press outside and not inside', () => {
    const p = menu('Tools');
    p.open();
    p.panel.querySelector('button')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(p.isOpen()).toBe(true);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(p.isOpen()).toBe(false);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(p.isOpen()).toBe(false);
  });
});
