import { describe, expect, it } from 'vitest';
import { ok } from '@pnyx/core';
import { createDevScreen } from '../../src/screen/dev-screen';
import { createLiveActivity } from '../../src/term/live';
import { PLAIN_CAPS } from '../../src/term/caps';
import { makeStyle, strip } from '../../src/term/style';
import type { Term } from '../../src/term/term';
import type { Key } from '../../src/wizard/types';

const INFO = {
  deckUrl: 'http://127.0.0.1:4000/index.html#token=abc',
  presenterUrl: 'http://127.0.0.1:4000/notes.html#token=abc',
  clickerUrl: undefined,
  qr: [],
  lan: false,
  port: 4000,
};

function rig(withKeys = true) {
  const writes: string[] = [];
  const s = makeStyle('mono');
  const activity = createLiveActivity(
    {
      write: (x) => void writes.push(x),
      clock: { now: () => 0, every: () => () => undefined },
      width: () => 100,
    },
    s,
    false,
  );
  const term = {
    caps: PLAIN_CAPS,
    out: { s, width: 100 },
    err: { s, width: 100 },
    activity,
    host: { stderr: (x: string) => void writes.push(x), now: () => 0 },
  } as unknown as Term;
  let press: ((k: Key) => void) | undefined;
  const opened: string[] = [];
  const quits: number[] = [];
  const screen = createDevScreen({
    term,
    title: 'pnyx dev',
    detail: 'deck.md',
    open: (url) => {
      opened.push(url);
      return Promise.resolve(ok(undefined));
    },
    keys: withKeys
      ? (fn) => {
          press = fn;
          return () => {
            press = undefined;
          };
        }
      : undefined,
    quit: () => void quits.push(1),
  });
  const text = () => strip(writes.join(''));
  return {
    screen,
    text,
    key: (name: string, ctrl = false) => press?.({ name, ctrl }),
    opened,
    quits,
    keysOn: () => press !== undefined,
  };
}

describe('the dev screen', () => {
  it('shows the header, both links, one line per build and the keys', () => {
    const r = rig();
    r.screen.announce(INFO);
    r.screen.built({ kind: 'ready', ms: 412, findings: ['slide 2 E_LINT_X: too small'] });
    r.screen.built({ kind: 'rebuilt', ms: 38, findings: [] });
    r.screen.built({ kind: 'failed', ms: 5, findings: [], error: 'E_PARSE_X: broken' });
    const t = r.text();
    expect(t).toContain('◆ pnyx dev  deck.md');
    expect(t).toMatch(/➜ Deck {7}http:\/\/127\.0\.0\.1:4000\/index\.html#token=abc/);
    expect(t).toMatch(/✓ built in 412ms {2}▲ 1 findings {2}l lists them/);
    expect(t).toMatch(/✓ rebuilt in 38ms {2}no findings/);
    expect(t).toMatch(/✗ build failed, the last good build stays up {2}E_PARSE_X: broken/);
    expect(t).toContain('d deck · p presenter · l findings · c clear · q quit');
    expect(t).not.toContain('too small');
  });

  it('opens the pages, lists the findings, clears and quits on its keys', async () => {
    const r = rig();
    r.screen.announce(INFO);
    r.screen.built({ kind: 'ready', ms: 1, findings: ['slide 2 E_LINT_X: too small'] });
    r.key('p');
    r.key('d');
    await Promise.resolve();
    expect(r.opened).toEqual([INFO.presenterUrl, INFO.deckUrl]);
    expect(r.text()).toContain('opened the presenter');
    r.key('l');
    expect(r.text()).toContain('▲ slide 2 E_LINT_X: too small');
    r.key('c');
    expect(r.text().split('◆ pnyx dev').length).toBe(3);
    r.key('q');
    r.key('c', true);
    expect(r.quits).toEqual([1, 1]);
    r.screen.close();
    expect(r.keysOn()).toBe(false);
  });

  it('has no key line when keys cannot be read', () => {
    const r = rig(false);
    r.screen.announce(INFO);
    expect(r.text()).not.toContain('q quit');
  });
});
