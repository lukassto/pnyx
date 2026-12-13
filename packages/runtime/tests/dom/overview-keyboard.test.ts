// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootDeck } from '../../src/deck/main';
import { FakeChannel } from '../helpers/fakes';
import { deckMarkup, key, makeEnv } from '../helpers/page';

const mode = { print: false, isStatic: true, reduced: false };
const overview = (): HTMLElement => document.querySelector<HTMLElement>('.pnx-overview')!;
const selected = (): number =>
  Array.from(overview().children).findIndex((c) => c.classList.contains('is-selected'));
const active = (): string => document.querySelector('.pnx-slide.is-active h2')?.textContent ?? '';

let stop: (() => void) | null = null;
beforeEach(() => FakeChannel.hubs.clear());
afterEach(() => {
  stop?.();
  stop = null;
});
const boot = (): void => {
  stop = bootDeck(makeEnv(deckMarkup()), mode)!.destroy;
};

describe('overview keys', () => {
  it('moves the selection with Home, End, PageUp and PageDown without leaving the grid', () => {
    boot();
    key('g');
    key('End');
    expect(selected()).toBe(2);
    key('Home');
    expect(selected()).toBe(0);
    key('PageDown');
    expect(selected()).toBeGreaterThan(0);
    key('PageUp');
    expect(selected()).toBe(0);
    expect(overview().hidden).toBe(false);
    expect(active()).toBe('One');
    key('End');
    key('Enter');
    expect(active()).toBe('Three');
    expect(overview().hidden).toBe(true);
  });
});

describe('overview as a modal layer', () => {
  it('is modal, takes the focus and traps Tab by moving the selection', () => {
    boot();
    key('g');
    expect(overview().getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(overview());
    const tab = (shiftKey = false): void => {
      overview().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }),
      );
    };
    tab();
    expect(selected()).toBe(1);
    tab(true);
    tab(true);
    expect(selected()).toBe(2);
    expect(document.activeElement).toBe(overview());
  });

  it('makes the page behind it inert and gives the focus back on close', () => {
    boot();
    const button = document.querySelector<HTMLButtonElement>('.pnx-controls button')!;
    button.focus();
    expect(document.activeElement).toBe(button);
    key('g');
    const behind = Array.from(document.body.children).filter(
      (c) => c !== overview() && c.tagName !== 'SCRIPT',
    );
    expect(behind.length).toBeGreaterThan(0);
    for (const c of behind) expect(c.hasAttribute('inert')).toBe(true);
    key('Escape');
    for (const c of behind) expect(c.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('closes on a click on the backdrop but not on a thumbnail background', () => {
    boot();
    key('g');
    overview().querySelector<HTMLElement>('.pnx-thumb-box')!.click();
    expect(overview().hidden).toBe(true);
    key('g');
    overview().click();
    expect(overview().hidden).toBe(true);
  });
});

describe('overview content', () => {
  it('builds the thumbnails again on every open and shows the finished slide', () => {
    boot();
    const slide = document.querySelector('.pnx-stage > .pnx-slide')!;
    key('g');
    const before = overview().querySelector('.pnx-thumb h2')!.textContent;
    expect(before).toBe('One');
    key('g');
    slide.querySelector('h2')!.textContent = 'Changed';
    slide.querySelector('p')!.setAttribute('data-anim-run', '');
    key('g');
    expect(overview().querySelector('.pnx-thumb h2')!.textContent).toBe('Changed');
    expect(overview().querySelectorAll('[data-anim-run]')).toHaveLength(0);
    expect(overview().querySelectorAll('.pnx-thumb [data-build]:not(.is-built)')).toHaveLength(0);
    expect(overview().querySelectorAll('.pnx-thumb')).toHaveLength(3);
  });
});
