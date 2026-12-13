// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { detectDev } from '../../src/edit/dev';
import { createEditUi } from '../../src/edit/edit-ui';
import { createSlideEdit } from '../../src/edit/edit-slide';
import type { Dev } from '../../src/edit/dev';
import type { EditJob, EditResult } from '../../src/logic/edit';
import { bootSpeaker as bootNotes } from '../../src/speaker/boot';
import { loadEditBundle } from '../../src/notes/host';
import type { Env } from '../../src/dom/env';
import { FakeChannel } from '../helpers/fakes';
import { fixRect, key, makeEnv, notesMarkup } from '../helpers/page';

// The type parameter only picks the element type the test expects.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
const $ = <T extends Element = HTMLElement>(sel: string): T => document.querySelector<T>(sel)!;
const settle = async (): Promise<void> => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};
const LIVE = '<script src="/__pnyx/live.js"></script>';
let stop: (() => void) | null = null;

beforeEach(() => {
  FakeChannel.hubs.clear();
  window.history.replaceState(null, '', '/notes.html');
});
afterEach(() => {
  stop?.();
  stop = null;
});

interface Call {
  url: string;
  init: RequestInit | undefined;
}
function http(routes: Record<string, (init?: RequestInit) => Response>): {
  calls: Call[];
  fn: NonNullable<Env['http']>;
} {
  const calls: Call[] = [];
  return {
    calls,
    fn: (url, init) => {
      calls.push({ url, init });
      const path = new URL(url).pathname;
      const route = routes[path];
      return Promise.resolve(route ? route(init) : new Response('no', { status: 404 }));
    },
  };
}
const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('detecting pnyx dev', () => {
  const withLive = (extra: Partial<Env> = {}): Env => {
    const env = makeEnv(notesMarkup() + LIVE);
    return Object.assign(env, extra);
  };
  it('does nothing and asks nothing on a static page', async () => {
    const h = http({});
    const env = Object.assign(makeEnv(notesMarkup()), { http: h.fn });
    expect(await detectDev(env, null)).toBeNull();
    expect(h.calls).toHaveLength(0);
  });
  it('asks the dev server, takes the endpoints from its answer and sends the bearer token', async () => {
    const h = http({
      '/__pnyx/capabilities': () => json({ edit: '/__pnyx/edit', marks: '/__pnyx/marks' }),
      '/__pnyx/edit': (init) =>
        init?.method === 'POST'
          ? json({ baseHash: 'h2' })
          : json({ text: 'Source', baseHash: 'h1' }),
      '/__pnyx/marks': () => json({ ok: true }),
    });
    const dev = (await detectDev(withLive({ http: h.fn }), 'frag'))!;
    expect(dev.hasMarks).toBe(true);
    expect(await dev.read('s1', 'notes')).toEqual({ text: 'Source', hash: 'h1' });
    const res = await dev.send({ slideId: 's1', field: 'notes', patch: { text: 'x' } }, 'h1');
    expect(res).toEqual({ ok: true, baseHash: 'h2' });
    const post = h.calls.find((c) => c.init?.method === 'POST')!;
    expect((post.init?.headers as Record<string, string>).Authorization).toBe('Bearer frag');
    expect(JSON.parse(post.init?.body as string)).toEqual({
      slideId: 's1',
      field: 'notes',
      patch: { text: 'x' },
      baseHash: 'h1',
    });
    expect(await dev.postMarks({ v: 1, deck: 'd', title: 't', marks: [] })).toBe(true);
    expect(dev.layouts).toBeNull();
  });
  it('makes the layout files client when the server names a layout endpoint', async () => {
    const h = http({
      '/__pnyx/capabilities': () => json({ edit: '/__pnyx/edit', layouts: '/__pnyx/layouts' }),
      '/__pnyx/layouts': () => json({ dirs: { user: null, project: './p/' }, items: [] }),
    });
    const dev = (await detectDev(withLive({ http: h.fn }), 'frag'))!;
    expect((await dev.layouts?.list())?.dirs.project).toBe('./p/');
    const get = h.calls.at(-1)!;
    expect((get.init?.headers as Record<string, string>).Authorization).toBe('Bearer frag');
  });
  it('ignores a token in the answer: only the address fragment gives one', async () => {
    const h = http({
      '/__pnyx/capabilities': () => json({ edit: '/__pnyx/edit', token: 'srv' }),
      '/__pnyx/edit': () => json({ baseHash: 'h' }),
    });
    const dev = (await detectDev(withLive({ http: h.fn }), null))!;
    expect(dev.hasMarks).toBe(false);
    await dev.send({ slideId: 's', field: 'notes', patch: {} }, null);
    expect((h.calls.at(-1)?.init?.headers as Record<string, string>).Authorization).toBeUndefined();
    expect(await dev.postMarks({ v: 1, deck: 'd', title: 't', marks: [] })).toBe(false);
  });
  it('maps server answers to results', async () => {
    let status = 409;
    const h = http({
      '/__pnyx/capabilities': () => json({ edit: '/__pnyx/edit' }),
      '/__pnyx/edit': () => json({}, status),
    });
    const dev = (await detectDev(withLive({ http: h.fn }), 't'))!;
    const job: EditJob = { slideId: 's', field: 'notes', patch: {} };
    const kinds: string[] = [];
    for (status of [409, 401, 422, 500]) {
      const r = (await dev.send(job, null)) as { kind: string };
      kinds.push(r.kind);
    }
    expect(kinds).toEqual(['stale', 'auth', 'invalid', 'network']);
    expect(
      await detectDev(withLive({ http: () => Promise.reject(new Error('down')) }), 't'),
    ).toBeNull();
  });
  it('refuses a server that is not the page origin, one without an edit path, and a failed answer', async () => {
    const other = http({ '/__pnyx/capabilities': () => json({ edit: '/__pnyx/edit' }) });
    const env = makeEnv(
      notesMarkup() + '<script src="https://evil.example/__pnyx/live.js"></script>',
    );
    expect(await detectDev(Object.assign(env, { http: other.fn }), null)).toBeNull();
    const none = http({ '/__pnyx/capabilities': () => json({ marks: '/__pnyx/marks' }) });
    expect(await detectDev(withLive({ http: none.fn }), null)).toBeNull();
    const bad = http({ '/__pnyx/capabilities': () => json({}, 500) });
    expect(await detectDev(withLive({ http: bad.fn }), null)).toBeNull();
    const absolute = http({
      '/__pnyx/capabilities': () => json({ edit: 'https://evil.example/e' }),
    });
    expect(await detectDev(withLive({ http: absolute.fn }), null)).toBeNull();
  });
});

describe('loading the editing bundle', () => {
  it('adds the script next to the live script, and only when there is one', () => {
    loadEditBundle(makeEnv(notesMarkup()));
    expect(document.querySelectorAll('script[src]')).toHaveLength(0);
    loadEditBundle(makeEnv(notesMarkup() + LIVE));
    expect(document.querySelector('script[src="/__pnyx/edit.js"]')).not.toBeNull();
  });
  it('enables the editing UI once the bundle attaches', () => {
    const env = makeEnv(notesMarkup() + LIVE);
    stop = bootNotes(env)!;
    expect(document.querySelector('[data-dev]')).toBeNull();
    const host = (window as unknown as { pnyx: { host: { attach(a: unknown): void } } }).pnyx.host;
    host.attach({
      hasMarks: true,
      postMarks: () => Promise.resolve(true),
      toggleEdit: () => undefined,
      editing: () => false,
      slideChanged: () => undefined,
      stopTextEdit: () => undefined,
    });
    expect(document.querySelector('[data-dev]')).not.toBeNull();
  });
});

/** A notes page with the editing UI attached to a scripted dev server. */
function editing(results: EditResult[] = []) {
  const env = makeEnv(notesMarkup());
  stop = bootNotes(env)!;
  const sent: { job: EditJob; base: string | null }[] = [];
  const dev: Dev = {
    hasMarks: true,
    read: () => Promise.resolve({ text: 'Source **notes**', hash: 'h1' }),
    send: (job, base) => {
      sent.push({ job, base });
      return Promise.resolve(results.shift() ?? { ok: true, baseHash: `h${sent.length + 1}` });
    },
    postMarks: () => Promise.resolve(true),
  };
  const host = (window as unknown as { pnyx: { host: Parameters<typeof createEditUi>[2] } }).pnyx
    .host;
  const ui = createEditUi(host.ctx, dev, host);
  return { env, dev, sent, ui, host };
}

describe('editing notes', () => {
  it('loads the source into a textarea, saves after the quiet time and offers undo', async () => {
    const { env, sent, ui } = editing();
    key('E', { shiftKey: true });
    ui.toggle();
    await settle();
    const area = $<HTMLTextAreaElement>('.pnx-notes-edit');
    expect(area.value).toBe('Source **notes**');
    expect(document.activeElement).toBe(area);
    area.value = 'Source **notes** more';
    area.dispatchEvent(new Event('input'));
    expect($('.pnx-save').textContent).toBe('Saving...');
    expect(document.documentElement.hasAttribute('data-pnx-dirty')).toBe(true);
    env.clock.advance(900);
    await settle();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.base).toBe('h1');
    expect(sent[0]?.job.patch.text).toBe('Source **notes** more');
    expect($('.pnx-save').textContent).toMatch(/^Saved \d\d:\d\d$/);
    expect($('.pnx-ui-toast:last-child > span').textContent).toContain('Saved notes of slide 1');
    $('.pnx-ui-toast:last-child .pnx-ui-btn').click();
    expect(area.value).toBe('Source **notes**');
    env.clock.advance(900);
    await settle();
    expect(sent.at(-1)?.job.patch.text).toBe('Source **notes**');
    area.blur();
    area.dispatchEvent(new Event('blur'));
    await settle();
    expect(document.documentElement.hasAttribute('data-pnx-dirty')).toBe(false);
  });
  it('does not take shortcuts while typing', async () => {
    const { ui } = editing();
    ui.toggle();
    await settle();
    const area = $<HTMLTextAreaElement>('.pnx-notes-edit');
    for (const k of ['m', 'd', 'ArrowRight', 'b'])
      area.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    expect($('.pnx-preview-current').getAttribute('data-tool')).toBe('pointer');
    expect(document.querySelector('.pnx-ui-counter')?.textContent).toBe('1 / 3');
  });
  it('keeps a local draft until the server confirms, and offers it again after a reload', async () => {
    const { env, ui } = editing([{ ok: false, kind: 'network' }]);
    ui.toggle();
    await settle();
    const area = $<HTMLTextAreaElement>('.pnx-notes-edit');
    area.value = 'unsaved words';
    area.dispatchEvent(new Event('input'));
    expect(env.storage.map.get('pnyx:testdeck:draft:s0')).toBe('unsaved words');
    env.clock.advance(900);
    await settle();
    expect($('.pnx-save').getAttribute('data-state')).toBe('failed');
    expect(env.storage.map.get('pnyx:testdeck:draft:s0')).toBe('unsaved words');
    $<HTMLButtonElement>('.pnx-ui-panel.notes .sp .pnx-link').click();
    await settle();
    expect($('.pnx-save').getAttribute('data-state')).toBe('saved');
    expect(env.storage.map.has('pnyx:testdeck:draft:s0')).toBe(false);
  });
  it('restores a draft with a way to discard it', async () => {
    const env = makeEnv(notesMarkup());
    env.storage.setItem('pnyx:testdeck:draft:s0', 'left over');
    stop = bootNotes(env)!;
    const host = (window as unknown as { pnyx: { host: Parameters<typeof createEditUi>[2] } }).pnyx
      .host;
    const ui = createEditUi(
      host.ctx,
      {
        hasMarks: false,
        read: () => Promise.resolve({ text: 'server', hash: 'h' }),
        send: () => Promise.resolve({ ok: true, baseHash: 'h' }),
        postMarks: () => Promise.resolve(true),
      },
      host,
    );
    ui.toggle();
    await settle();
    const area = $<HTMLTextAreaElement>('.pnx-notes-edit');
    expect(area.value).toBe('left over');
    expect($('.pnx-ui-toast:last-child > span').textContent).toContain('Restored an unsaved edit');
    $('.pnx-ui-toast:last-child .pnx-ui-btn').click();
    expect(area.value).toBe('server');
    expect(env.storage.map.has('pnyx:testdeck:draft:s0')).toBe(false);
  });
  it('says so and offers a reload when the file changed on disk, and keeps the text', async () => {
    const { env, ui } = editing([{ ok: false, kind: 'stale' }]);
    const reload = vi.fn();
    (env.win.location as unknown as { reload: () => void }).reload = reload;
    ui.toggle();
    await settle();
    const area = $<HTMLTextAreaElement>('.pnx-notes-edit');
    area.value = 'mine';
    area.dispatchEvent(new Event('input'));
    env.clock.advance(900);
    await settle();
    expect($('.pnx-save').getAttribute('data-state')).toBe('conflict');
    expect($('.pnx-ui-toast:last-child > span').textContent).toContain('deck.md changed on disk');
    expect(area.value).toBe('mine');
    $('.pnx-ui-toast:last-child .pnx-ui-btn').click();
    expect(reload).toHaveBeenCalled();
  });
  it('tells about a refused token', async () => {
    const { env, ui } = editing([{ ok: false, kind: 'auth' }]);
    ui.toggle();
    await settle();
    const area = $<HTMLTextAreaElement>('.pnx-notes-edit');
    area.value = 'x';
    area.dispatchEvent(new Event('input'));
    env.clock.advance(900);
    await settle();
    expect($('.pnx-ui-toast:last-child > span').textContent).toContain('refused the edit');
  });
  it('saves on blur, loads the next slide when it changes, and leaves edit mode with Escape', async () => {
    const { sent, ui } = editing();
    ui.toggle();
    await settle();
    const area = $<HTMLTextAreaElement>('.pnx-notes-edit');
    area.value = 'quick';
    area.dispatchEvent(new Event('input'));
    area.dispatchEvent(new Event('blur'));
    await settle();
    expect(sent).toHaveLength(1);
    ui.slideChanged();
    await settle();
    expect(ui.editing()).toBe(true);
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.editing()).toBe(false);
    expect(document.querySelector('.pnx-notes-edit')).toBeNull();
    expect($('.pnx-ui-notes-body em').textContent).toBe('One');
  });
});

describe('editing slide text and adding slides', () => {
  function textEditing(results: EditResult[] = []) {
    const env = makeEnv(notesMarkup());
    stop = bootNotes(env)!;
    const sent: EditJob[] = [];
    const dev: Dev = {
      hasMarks: false,
      read: () => Promise.resolve(null),
      send: (job) => {
        sent.push(job);
        return Promise.resolve(results.shift() ?? { ok: true, baseHash: 'h' });
      },
      postMarks: () => Promise.resolve(true),
    };
    const host = (window as unknown as { pnyx: { host: Parameters<typeof createEditUi>[2] } }).pnyx
      .host;
    fixRect($('.pnx-preview-current .pnx-stage'), { left: 0, top: 0, width: 1000, height: 562 });
    const edit = createSlideEdit(host.ctx, dev, host.preview);
    return { env, sent, edit };
  }
  const toggle = (): HTMLButtonElement =>
    document.querySelectorAll<HTMLButtonElement>('.pnx-editbar .pnx-btn')[0]!;
  it('makes only plain text blocks editable and sends the old and new text', async () => {
    const { env, sent, edit } = textEditing();
    const slide = $('.pnx-preview-current .pnx-slide');
    slide.append(Object.assign(document.createElement('p'), { innerHTML: 'with <b>bold</b>' }));
    toggle().click();
    const h2 = $('.pnx-preview-current h2');
    expect(h2.getAttribute('contenteditable')).toBe('plaintext-only');
    expect(slide.querySelector('p:last-child')?.hasAttribute('contenteditable')).toBe(false);
    h2.textContent = 'One, edited';
    h2.dispatchEvent(new Event('input'));
    expect(edit.dirty()).toBe(true);
    env.clock.advance(900);
    await settle();
    expect(sent[0]).toEqual({
      slideId: 's0',
      field: 'text',
      patch: { before: 'One', after: 'One, edited' },
    });
    h2.textContent = 'One, edited again';
    h2.dispatchEvent(new Event('input'));
    h2.dispatchEvent(new Event('blur'));
    await settle();
    expect(sent[1]?.patch.before).toBe('One, edited');
    toggle().click();
    expect(h2.hasAttribute('contenteditable')).toBe(false);
  });
  it('puts the old text back when the server cannot place the change', async () => {
    const { env } = textEditing([{ ok: false, kind: 'invalid' }]);
    toggle().click();
    const h2 = $('.pnx-preview-current h2');
    h2.textContent = 'Changed';
    h2.dispatchEvent(new Event('input'));
    env.clock.advance(900);
    await settle();
    expect(h2.textContent).toBe('One');
    expect($('.pnx-ui-toast:last-child > span').textContent).toContain('cannot be edited here');
  });
  it('adds a slide after this one from a title and clears the field', async () => {
    const { sent } = textEditing();
    const title = $<HTMLInputElement>('.pnx-editbar input');
    const add = document.querySelectorAll<HTMLButtonElement>('.pnx-editbar .pnx-btn')[1]!;
    add.click();
    expect(sent).toHaveLength(0);
    title.value = 'A new idea';
    add.click();
    await settle();
    expect(sent[0]).toEqual({ slideId: 's0', field: 'new-slide', patch: { title: 'A new idea' } });
    expect(title.value).toBe('');
    expect($('.pnx-ui-toast:last-child > span').textContent).toContain('Slide added');
  });
});
