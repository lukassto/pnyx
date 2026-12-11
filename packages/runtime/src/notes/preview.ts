// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import { h, setVar } from '../dom/h';
import { type Overlay, createOverlay } from '../dom/ink';
import type { Mark } from '../logic/state';
import { mountStage } from '../dom/stage';
import { canvasOf } from '../logic/stage';
import type { TbData } from '../types';

export interface Preview {
  readonly el: HTMLElement;
  readonly viewport: HTMLElement;
  /** The scaled stage. Pointer positions are normalised against its rectangle. */
  readonly stage: HTMLElement;
  readonly overlay: Overlay;
  show(slide: number | null, step: number): void;
  stop(): void;
}

/** A scaled copy of one slide taken from `<template id="pnx-slides">`. */
export function createPreview(
  env: Env,
  data: TbData,
  slides: readonly HTMLElement[],
  cls: string,
  ink: {
    interactive?: boolean;
    label?: (m: Mark) => string;
    remove?: (n: number) => string;
  } = {},
): Preview {
  const canvas = canvasOf(data.aspect);
  const overlay = createOverlay(env, canvas, ink);
  const stage = h(env.doc, 'div', { class: 'pnx-stage' });
  const viewport = h(env.doc, 'div', { class: 'pnx-viewport' }, stage);
  const el = h(env.doc, 'div', { class: `pnx-preview ${cls}` }, viewport);
  setVar(el, '--pnx-ratio', `${canvas.w} / ${canvas.h}`);
  setVar(el, '--pnx-ratio-n', canvas.w / canvas.h);
  const fit = mountStage(env, viewport, data.aspect);
  let last = '';
  return {
    el,
    viewport,
    stage,
    overlay,
    stop: fit.stop,
    show: (slide, step) => {
      // Strokes and marks arrive as state events many times a second. The slide itself only changes with the position.
      const key = `${slide}.${step}`;
      if (key === last) return;
      last = key;
      el.classList.toggle('is-empty', slide === null);
      const src = slide === null ? undefined : slides[slide];
      if (!src) return void stage.replaceChildren();
      const clone = src.cloneNode(true) as HTMLElement;
      clone.removeAttribute('id');
      clone.classList.add('is-active');
      clone
        .querySelectorAll<HTMLElement>('[data-build]')
        .forEach((e) =>
          e.classList.toggle('is-built', Number(e.getAttribute('data-build')) <= step),
        );
      clone.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      stage.replaceChildren(clone, overlay.el);
      fit.refresh();
    },
  };
}
