// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { isDrag, nextNumber, normalise } from '../logic/marks';
import { visibleMarks } from '../logic/state';
import type { Ctx } from './ctx';
import type { DrawState } from './draw';
import { listen } from './listen';
import type { MarkActions } from './mark-actions';
import { createMarkDraft } from './mark-draft';
import { createMarkHint } from './mark-hint';
import type { Preview } from './preview';

type Point = readonly [number, number];

/** The live box of a drag, from its start to the pointer, labelled with the number it will get. */
function showRegion(overlay: Preview['overlay'], from: Point, to: Point, n: number): void {
  const box = {
    x: Math.min(from[0], to[0]),
    y: Math.min(from[1], to[1]),
    w: Math.abs(to[0] - from[0]),
    h: Math.abs(to[1] - from[1]),
  };
  overlay.region(box, String(n), false);
}

export interface MarkTool {
  /** Call after the tool changed: shows or hides the hint pill and the feedback. The first time marks mode is entered it says where marks go. */
  refresh(): void;
  /** Repaint the "Visible to the audience" or "Private" badges after a setting changed. */
  paint(): void;
  stop(): void;
}

/**
 * Mark mode with feedback before, during and after the click: a hint pill,
 * a pin that follows the pointer and a live box while dragging. A click drops a numbered pin, a drag draws a numbered box, both anywhere on the slide.
 * While the presenter draws, the mark in progress is mirrored to the deck, and Esc discards it.
 */
export function bindMarkTool(
  ctx: Ctx,
  preview: Preview,
  draw: DrawState,
  actions: MarkActions,
  on: { cancel(): void },
): MarkTool {
  const { session, settings, hints, t } = ctx;
  const { overlay, viewport, stage } = preview;
  let origin: [number, number] | null = null;
  const hint = createMarkHint(ctx, on.cancel);
  const draft = createMarkDraft(ctx);
  const active = (): boolean => draw.tool === 'mark';
  const at = (e: PointerEvent): [number, number] =>
    normalise(stage.getBoundingClientRect(), e.clientX, e.clientY);
  const reset = (): void => {
    if (origin) draft.discard();
    origin = null;
    overlay.ghost(null);
    overlay.region(null, '', false);
  };
  const drawRegion = (from: Point, to: Point): void =>
    showRegion(overlay, from, to, nextNumber(visibleMarks(session.state(), session.nav().slide)));
  const move = (e: PointerEvent): void => {
    if (!active()) return;
    const p = at(e);
    if (!origin) {
      overlay.ghost((e.target as Element).closest('.pnx-mark') ? null : p);
      return;
    }
    overlay.ghost(null);
    const box = isDrag(origin, p);
    if (box) drawRegion(origin, p);
    draft.mirror(origin, box ? p : origin, box);
  };
  const down = (e: PointerEvent): void => {
    if (!active() || e.button > 0 || (e.target as Element).closest('.pnx-mark')) return;
    e.preventDefault();
    viewport.setPointerCapture?.(e.pointerId);
    origin = at(e);
    draft.mirror(origin, origin, false);
  };
  const up = (e: PointerEvent): void => {
    if (!origin || !active()) return reset();
    const p = at(e);
    const drag = isDrag(origin, p);
    const start = origin;
    // The committed mark reaches the deck before the draft goes, so the box never blinks out.
    actions.add(session.nav().slide, { kind: drag ? 'box' : 'pin', a: start, b: drag ? p : start });
    reset();
  };
  const stopListening = listen(viewport, [
    ['pointermove', move],
    ['pointerdown', down],
    ['pointerup', up],
    ['pointercancel', reset],
    ['pointerleave', reset],
  ]);
  return {
    paint: hint.paint,
    refresh: () => {
      hint.setVisible(active());
      if (!active()) return reset();
      hint.paint();
      if (hints.seen('mark')) return;
      hints.mark('mark');
      ctx.toast.show(
        t(settings.get('mirrorMarks') === 'on' ? 'mark.firstHint' : 'mark.hintPrivate'),
      );
    },
    stop: stopListening,
  };
}
