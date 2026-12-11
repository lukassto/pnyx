// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createFlowDriver, deckFlows, motionPaused } from '../../src/deck/flow-drive';
import { createSlides } from '../../src/deck/slides';
import { readData } from '../../src/dom/data';
import { initialState } from '../../src/logic/state';
import { deckMarkup, makeEnv } from '../helpers/page';

const calm = { print: false, isStatic: false, reduced: false };

function deck() {
  const env = makeEnv(deckMarkup());
  const stage = document.querySelector<HTMLElement>('.pnx-stage')!;
  const data = readData(document);
  if (data === null) throw new Error('fixture');
  const slides = createSlides(env, stage, data, { ...calm, isStatic: true }, null);
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('.pnx-slide'));
  return { env, stage, slides, nodes };
}

describe('runtime state for CSS', () => {
  it('writes step, progress and direction on the slide and the deck position on the stage', () => {
    const { stage, slides, nodes } = deck();
    slides.show(1, 1);
    const s = nodes[1]!;
    expect(s.getAttribute('data-pnx-step')).toBe('1');
    expect(s.getAttribute('data-pnx-dir')).toBe('forward');
    expect(s.style.getPropertyValue('--pnx-steps')).toBe('2');
    expect(s.style.getPropertyValue('--pnx-progress')).toBe('0.5');
    expect(stage.style.getPropertyValue('--pnx-index')).toBe('1');
    expect(stage.style.getPropertyValue('--pnx-deck-progress')).toBe('0.5');
    slides.show(1, 0);
    expect(s.getAttribute('data-pnx-dir')).toBe('back');
    slides.show(0, 2);
    expect(nodes[0]?.getAttribute('data-pnx-dir')).toBe('back');
  });
  it('fires enter, step and leave events with the position', () => {
    const { slides, nodes } = deck();
    const seen: string[] = [];
    nodes.forEach((n, i) => {
      for (const type of ['pnx:enter', 'pnx:step', 'pnx:leave'])
        n.addEventListener(type, (e) => {
          const d = (e as CustomEvent<{ step: number; dir: string }>).detail;
          seen.push(`${type}@${i}:${d.step}:${d.dir}`);
        });
    });
    slides.show(0, 0);
    slides.show(0, 1);
    slides.show(1, 0);
    expect(seen).toEqual([
      'pnx:enter@0:0:forward',
      'pnx:step@0:1:forward',
      'pnx:leave@0:0:forward',
      'pnx:enter@1:0:forward',
    ]);
  });
});

describe('the pause', () => {
  const session = (motion: boolean, running: boolean | null) => {
    const s = initialState(0);
    const timer =
      running === null ? s.timer : { ...s.timer, v: { running, baseMs: 5000, since: 1 } };
    return {
      state: () => ({ ...s, timer, motion: { ...s.motion, v: motion } }),
      nav: () => s.nav.v,
    };
  };
  it('is the motion register or a paused talk timer', () => {
    expect(motionPaused(session(false, null))).toBe(false);
    expect(motionPaused(session(true, null))).toBe(true);
    expect(motionPaused(session(false, false))).toBe(true);
    expect(motionPaused(session(false, true))).toBe(false);
  });
  it('marks the page root and fires pause and resume once each', () => {
    const env = makeEnv('<div class="pnx-stage"><section class="pnx-slide"></section></div>');
    const stage = document.querySelector<HTMLElement>('.pnx-stage')!;
    let paused = true;
    const events: string[] = [];
    document.addEventListener('pnx:pause', () => events.push('pause'));
    document.addEventListener('pnx:resume', () => events.push('resume'));
    const flows = deckFlows(env, stage, calm, {
      state: () => session(paused, null).state(),
      nav: () => ({ slide: 0, step: 0, tEl: 0 }),
    } as never);
    flows.sync();
    flows.sync();
    expect(document.documentElement.hasAttribute('data-pnx-paused')).toBe(true);
    paused = false;
    flows.sync();
    expect(document.documentElement.hasAttribute('data-pnx-paused')).toBe(false);
    expect(events).toEqual(['pause', 'resume']);
    flows.stop();
  });
  it('drives a scene by the count the renderer wrote, clamped because the page is data', () => {
    const env = makeEnv(
      '<section class="pnx-slide"><div class="pnx-scene" data-drive="auto" data-count="3" data-interval="1" data-repeat="once"></div></section><section class="pnx-slide"><div class="pnx-scene" data-drive="auto" data-count="999999"></div></section>',
    );
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.pnx-slide'));
    const driver = createFlowDriver(env, nodes, false);
    const scene = (i: number) => nodes[i]?.querySelector('.pnx-scene')?.getAttribute('data-tick');
    driver.show(0, false);
    expect(scene(0)).toBe('1');
    env.clock.advance(800);
    expect(scene(0)).toBe('2');
    env.clock.advance(800 * 5);
    expect(scene(0)).toBe('3');
    driver.show(1, false);
    expect(scene(1)).toBe('1');
    env.clock.advance(1600 * 30);
    expect(scene(1)).toBe('1');
    driver.stop();
  });
});
