// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';
import { createThrottle } from '../logic/arrow';
import type { ToolName } from '../logic/keys';
import { normalise } from '../logic/marks';
import type { Session } from '../logic/session-types';
import { createStroke } from './draw-stroke';
import { listen } from './listen';

/** The tool in hand. `none` is the state after leaving the pointer by its own key. */
export type Tool = 'none' | ToolName;

/** The tool and pen colour index shared by the toolbar, the drawing and the keys. */
export interface DrawState {
  tool: Tool;
  color: number;
}

interface Live {
  local(tool: 'pen' | 'highlighter', pts: readonly number[]): void;
  /** Whether the mouse arrow is mirrored on the deck (a setting). */
  arrow(): boolean;
  /** Neighbours each point averages with on either side (the smoothing setting). */
  smoothing(): number;
  /** The eraser touched this point: marks under it go too, not only strokes. */
  eraseMarks(slide: number, x: number, y: number): void;
  /** The laser and the mirrored arrow drawn on this page's preview too, as the audience sees them. */
  echo: {
    laser(on: boolean, x: number, y: number): void;
    cursor(on: boolean, x: number, y: number): void;
  };
}

/** A gate that lets a call through at most once per `ms`. */
function createGate(clock: Env['clock']): (ms: number) => boolean {
  let last = 0;
  return (ms) => {
    const now = clock.now();
    if (now - last < ms) return false;
    last = now;
    return true;
  };
}

/** The tools that need a press on the preview to start a gesture. */
const PRESS_TOOLS: readonly Tool[] = ['pen', 'highlighter', 'eraser'];

/** The pointer left the preview: the laser and the mirrored arrow go out, here and on the deck. */
function leaveTool(
  tool: Tool,
  session: Session,
  live: Live,
  slide: number,
  resetArrow: () => void,
): void {
  if (tool === 'laser') {
    session.pointer(false, 0, 0, slide);
    live.echo.laser(false, 0, 0);
  }
  if (tool === 'pointer') {
    resetArrow();
    session.cursor(false, 0, 0, slide);
    live.echo.cursor(false, 0, 0);
  }
}

/**
 * Pointer input on the current preview: mouse arrow, laser, pen, highlighter, eraser. Marks have their own
 * module because they give feedback before the click.
 * Works with mouse, touch and stylus. Coalesced events give smooth curves on fast strokes.
 */
export function bindDraw(
  env: Env,
  surface: HTMLElement,
  stage: HTMLElement,
  session: Session,
  state: DrawState,
  live: Live,
): () => void {
  let pressed = false;
  const arrow = createThrottle(env.clock, (x: number, y: number) =>
    session.cursor(true, x, y, slide()),
  );
  const pos = (e: PointerEvent): [number, number] =>
    normalise(stage.getBoundingClientRect(), e.clientX, e.clientY);
  const slide = (): number => session.nav().slide;
  const painting = (): boolean => state.tool === 'pen' || state.tool === 'highlighter';
  const throttled = createGate(env.clock);
  const stroke = createStroke({
    session,
    tool: () => state.tool as 'pen' | 'highlighter',
    color: () => state.color,
    slide,
    smoothing: live.smoothing,
    local: (pts) => live.local(state.tool as 'pen', pts),
    due: () => throttled(DEFAULTS.liveThrottleMs),
  });

  const down = (e: PointerEvent): void => {
    if (!PRESS_TOOLS.includes(state.tool) || e.button > 0) return;
    e.preventDefault();
    surface.setPointerCapture?.(e.pointerId);
    const p = pos(e);
    pressed = true;
    stroke.begin(p);
    if (state.tool === 'eraser') {
      session.erase(slide(), p[0], p[1]);
      live.eraseMarks(slide(), p[0], p[1]);
    }
  };
  const dragging: Partial<Record<Tool, (e: PointerEvent, p: readonly [number, number]) => void>> = {
    pointer: (_e, p) => {
      if (!live.arrow()) return;
      arrow.push(p[0], p[1]);
      live.echo.cursor(true, p[0], p[1]);
    },
    laser: (_e, p) => {
      if (throttled(DEFAULTS.pointerThrottleMs)) session.pointer(true, p[0], p[1], slide());
      live.echo.laser(true, p[0], p[1]);
      live.local('pen', []);
    },
    eraser: (_e, p) => {
      if (!pressed) return;
      session.erase(slide(), p[0], p[1]);
      live.eraseMarks(slide(), p[0], p[1]);
    },
    pen: (e) => extendStroke(e),
    highlighter: (e) => extendStroke(e),
  };
  const extendStroke = (e: PointerEvent): void => {
    if (!pressed) return;
    const batch = e.getCoalescedEvents?.() ?? [];
    stroke.extend((batch.length > 0 ? batch : [e]).map(pos));
  };
  const move = (e: PointerEvent): void => dragging[state.tool]?.(e, pos(e));
  const up = (): void => {
    if (!pressed) return;
    stroke.end(painting());
    pressed = false;
  };
  const leave = (): void => leaveTool(state.tool, session, live, slide(), arrow.reset);
  return listen(surface, [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerup', up],
    ['pointercancel', up],
    ['pointerleave', leave],
  ]);
}
