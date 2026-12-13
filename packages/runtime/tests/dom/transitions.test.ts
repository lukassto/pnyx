// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { createSlideTransition } from '../../src/deck/slide-transition';
import { parseTransitionSpec } from '../../src/logic/transition';
import { CHROME_CSS } from '../../src/index';
import { makeEnv } from '../helpers/page';

/** The stylesheet without spaces and quotes, so the checks do not depend on minification. */
const CSS = CHROME_CSS.replace(/[\s'"]/g, '');

const KINDS = ['wipe', 'iris', 'diag', 'scan', 'flip', 'glitch'] as const;
interface Doc {
  startViewTransition?: unknown;
}

function stage(transition: string) {
  const env = makeEnv(
    `<section class="pnx-slide" data-transition="${transition}"><i data-pnx-morph="logo"></i><i data-pnx-morph="bad name"></i></section><section class="pnx-slide" data-transition="${transition}"><i data-pnx-morph="logo"></i></section>`,
  );
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('.pnx-slide'));
  const names: string[][] = [];
  (document as unknown as Doc).startViewTransition = (cb: () => void) => {
    const seen = () =>
      nodes.map((n) => n.querySelector('i')?.style.getPropertyValue('view-transition-name') ?? '');
    names.push(seen());
    cb();
    names.push(seen());
    return { finished: Promise.resolve(), ready: Promise.resolve() };
  };
  return { env, nodes, names };
}

afterEach(() => {
  delete (document as unknown as Doc).startViewTransition;
});

describe('the rich transitions', () => {
  it('reads every kind by name and falls back to fade for an unknown one', () => {
    for (const kind of [...KINDS, 'morph', 'zoom', 'none'])
      expect(parseTransitionSpec(kind).style).toBe(kind);
    expect(parseTransitionSpec('melt').style).toBe('fade');
  });
  it('has in and out keyframes for every kind, reversed with the old slide on top going back', () => {
    for (const kind of KINDS) {
      expect(CSS).toContain(`@keyframespnx-vt-${kind}-in`);
      expect(CSS).toContain(`@keyframespnx-vt-${kind}-out`);
      const back = CSS.indexOf(
        `html[data-pnx-vt=${kind}][data-pnx-dir=back]::view-transition-old(pnx-slide)`,
      );
      expect(back).toBeGreaterThan(-1);
      expect(CSS.slice(back, back + 200)).toContain('animation-direction:reverse');
    }
  });
  it('turns every kind into a short cross-fade under reduced motion', () => {
    const media = CSS.slice(
      CSS.indexOf('@media(prefers-reduced-motion:reduce){::view-transition-old(*)'),
    );
    expect(media).toContain('animation-name:pnx-vt-calm-out!important');
    const { env, nodes } = stage('glitch');
    const run = createSlideTransition(env, { nodes, fallback: null, calm: false, reduced: true });
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    run(0, 1, () => undefined);
    expect(document.documentElement.getAttribute('data-pnx-vt')).toBe('fade');
  });
  it('marks the direction, so going back plays the kind reversed', () => {
    const { env, nodes } = stage('wipe');
    const run = createSlideTransition(env, { nodes, fallback: null, calm: false });
    run(1, 0, () => undefined);
    expect(document.documentElement.getAttribute('data-pnx-vt')).toBe('wipe');
    expect(document.documentElement.getAttribute('data-pnx-dir')).toBe('back');
  });
  it('names the morph elements of one slide at a time, and only checked ids', async () => {
    const { env, nodes, names } = stage('morph');
    const run = createSlideTransition(env, { nodes, fallback: null, calm: false });
    run(0, 1, () => undefined);
    expect(names).toEqual([
      ['pnx-m-logo', ''],
      ['none', 'pnx-m-logo'],
    ]);
    expect(nodes[0]?.querySelectorAll('i')[1]?.style.getPropertyValue('view-transition-name')).toBe(
      'none',
    );
    await Promise.resolve();
    await Promise.resolve();
    expect(nodes[1]?.querySelector('i')?.style.getPropertyValue('view-transition-name')).toBe(
      'none',
    );
  });
});
