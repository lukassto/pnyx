// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { classifyRelease } from '../logic/gesture';
import { type KeyAction, mapDeckKey, shouldIgnoreKey } from '../logic/keys';
import { type RepeatState, gateRepeat } from '../logic/repeat';
import type { Env } from '../dom/env';

export interface InputHandlers {
  action(a: KeyAction): void;
  /** Sees every key first. Return true when it was consumed, for example by the overview grid. */
  raw(e: KeyboardEvent): boolean;
  /** Pointer gestures: tap zones and swipes. */
  step(dir: 'next' | 'prev'): void;
  activity(): void;
  /** Whether swipes and edge taps count (a setting). */
  touch(): boolean;
  /** Whether held keys speed up (a setting). */
  accel(): boolean;
  /** Whether a mouse click on the page advances (the "Click to advance" setting). */
  click(): boolean;
}

/** What a click must not take over: controls, links, form fields, panels and opted-out areas. */
const INTERACTIVE =
  'button, a, input, select, textarea, summary, label, [contenteditable], [data-prevent-swipe], [data-no-advance], .pnx-overview, .pnx-help, .pnx-controls, .pnx-handle';

/** The keydown handler: ignores typing, lets the raw hook go first, throttles held keys. */
function keyHandler(env: Env, on: InputHandlers): (e: KeyboardEvent) => void {
  let held: RepeatState = { n: 0, last: 0 };
  return (e) => {
    const el = e.target as HTMLElement | null;
    if (el && shouldIgnoreKey(e, el.tagName, el.isContentEditable)) return;
    on.activity();
    if (on.raw(e)) {
      e.preventDefault();
      return;
    }
    const a = mapDeckKey(e);
    if (!a) return;
    e.preventDefault();
    const gate = gateRepeat(held, e.repeat, env.clock.now(), on.accel());
    held = gate.state;
    // Held keys: navigation accelerates, everything else fires once per press.
    if (gate.fire && (a.t === 'nav' || !e.repeat)) on.action(a);
  };
}

/** Keyboard (including clickers), swipe, edge click zones and idle tracking. */
export function bindInput(env: Env, root: HTMLElement, on: InputHandlers): () => void {
  const { win } = env;
  const onKey = keyHandler(env, on);
  let sx = 0;
  let sy = 0;
  let blocked = false;
  const down = (e: PointerEvent): void => {
    sx = e.clientX;
    sy = e.clientY;
    // data-prevent-swipe marks areas that need their own drags, such as a scrollable code block.
    blocked = (e.target as HTMLElement | null)?.closest('[data-prevent-swipe]') != null;
    on.activity();
  };
  const up = (e: PointerEvent): void => {
    const target = e.target as HTMLElement | null;
    if (blocked || target?.closest(INTERACTIVE)) return;
    const step = classifyRelease(
      {
        dx: e.clientX - sx,
        dy: e.clientY - sy,
        x: e.clientX,
        width: win.innerWidth,
        pointerType: e.pointerType,
        button: e.button,
        modified: e.shiftKey || e.ctrlKey || e.metaKey || e.altKey,
      },
      { click: on.click(), touch: on.touch() },
    );
    if (step !== null) on.step(step);
  };
  const move = (): void => on.activity();
  win.addEventListener('keydown', onKey);
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointerup', up);
  root.addEventListener('pointermove', move);
  return () => {
    win.removeEventListener('keydown', onKey);
    root.removeEventListener('pointerdown', down);
    root.removeEventListener('pointerup', up);
    root.removeEventListener('pointermove', move);
  };
}
