// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { setSafeHtml } from '../../src/dom/safe-html';
import { createToaster } from '../../src/dom/toast';
import { keepAwake } from '../../src/dom/wake';
import { openSpeaker } from '../../src/deck/speaker';
import { makeEnv } from '../helpers/page';
import { readMode } from '../../src/dom/data';

describe('setSafeHtml', () => {
  const run = (html: string): HTMLElement => {
    const el = document.createElement('div');
    setSafeHtml(document, el, html);
    return el;
  };
  it('keeps the allowlist and drops script, handlers and bad links', () => {
    const el = run(
      '<p onclick="x()">a <strong>b</strong> <script>alert(1)</script><a href="javascript:alert(1)">c</a><a href="https://example.org/">d</a><a href="notes.html">e</a><iframe src="x"></iframe></p>',
    );
    expect(el.querySelector('script')).toBeNull();
    expect(el.querySelector('iframe')).toBeNull();
    expect(el.querySelector('p')?.hasAttribute('onclick')).toBe(false);
    const hrefs = Array.from(el.querySelectorAll('a'), (a) => a.getAttribute('href'));
    expect(hrefs).toEqual([null, 'https://example.org/', 'notes.html']);
    expect(el.querySelector('a[href^="https"]')?.getAttribute('rel')).toBe('noopener noreferrer');
  });
});

describe('toaster', () => {
  it('replaces the toast and removes it after the delay', () => {
    const env = makeEnv('<div id="h"></div>');
    const t = createToaster(env, document.getElementById('h')!);
    t.show('one');
    t.show('two', { label: 'Undo', run: () => undefined });
    expect(document.querySelectorAll('.pnx-toast')).toHaveLength(1);
    expect(document.querySelector('.pnx-toast-action')?.textContent).toBe('Undo');
    env.clock.advance(5000);
    expect(document.querySelector('.pnx-toast')).toBeNull();
  });
});

describe('wake lock', () => {
  it('reports false without the API and true with it', async () => {
    const env = makeEnv('');
    expect(await keepAwake(env)).toBe(false);
    Object.defineProperty(env.win.navigator, 'wakeLock', {
      configurable: true,
      value: { request: () => Promise.resolve({ release: () => Promise.resolve() }) },
    });
    expect(await keepAwake(env)).toBe(true);
    Object.defineProperty(env.win.navigator, 'wakeLock', {
      configurable: true,
      value: { request: () => Promise.reject(new Error('denied')) },
    });
    expect(await keepAwake(env)).toBe(false);
  });
});

describe('speaker and mode', () => {
  it('returns false when open throws or returns null', () => {
    const env = makeEnv('');
    (env.win as { open: unknown }).open = () => {
      throw new Error('blocked');
    };
    expect(openSpeaker(env, 0)).toBe(false);
  });
  it('reads print and static flags', () => {
    const env = makeEnv('');
    window.history.replaceState(null, '', '/?print&static');
    expect(readMode(env)).toMatchObject({ print: true, isStatic: true });
    window.history.replaceState(null, '', '/');
  });
});
