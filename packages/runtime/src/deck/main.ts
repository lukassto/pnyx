// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type Mode, readData, readMode } from '../dom/data';
import type { Env } from '../dom/env';
import { createCursor } from '../dom/cursor';
import { createPageOverlay } from '../dom/ink';
import { createPrefs } from '../dom/prefs';
import { mountStage } from '../dom/stage';
import { redirectTarget } from '../logic/view';
import type { TbData } from '../types';
import { bootLive } from './boot-live';
import { prepareDocument, revealAllForPrint } from './page-setup';
import { createSlides } from './slides';
import { canvasOf } from '../logic/stage';

/** What `bootDeck` hands back: the activation hook and a way to stop the page. */
export interface DeckHandle {
  readonly onSlideActivate: ReturnType<typeof createSlides>['onActivate'];
  destroy(): void;
}

interface DeckParts {
  readonly stage: HTMLElement;
  readonly viewport: HTMLElement;
  readonly data: TbData;
}

/** The page parts a deck needs, or null when the page is not a deck. */
function findParts(env: Env): DeckParts | null {
  const data = readData(env.doc);
  const stage = env.doc.querySelector<HTMLElement>('.pnx-stage');
  const viewport = env.doc.querySelector<HTMLElement>('.pnx-viewport');
  return data && stage && viewport ? { data, stage, viewport } : null;
}

/** Boot the deck page. Returns null when the page has no data element. */
export function bootDeck(env: Env, mode: Mode = readMode(env)): DeckHandle | null {
  const { win } = env;
  const parts = findParts(env);
  if (!parts) return null;
  const { data, stage, viewport } = parts;
  const prefs = createPrefs(env, data.deckId);
  const target = mode.print
    ? null
    : redirectTarget('deck', win.location.href, prefs.settings.get('startView'));
  if (target !== null) {
    win.location.replace(target);
    return null;
  }
  prepareDocument(env, data, mode);
  // The live stage size: a `fill` stage changes it with the window, and the overlay and the
  // pointer place their 0..1 coordinates on it.
  const size = canvasOf(data.aspect);
  const overlay = createPageOverlay(env, size);
  const fit = mountStage(env, viewport, data.aspect, {
    stage,
    onCanvas: (w, h) => {
      size.w = w;
      size.h = h;
      overlay.resize(w, h);
    },
  });
  const slides = createSlides(env, stage, data, mode, viewport.getAttribute('data-transition'));
  stage.append(overlay.el);
  const cursor = createCursor(env, overlay.el, size);
  if (mode.print) {
    revealAllForPrint(stage);
    return { onSlideActivate: slides.onActivate, destroy: () => fit.stop() };
  }
  const live = bootLive(env, { ...parts, mode, prefs, slides, overlay, cursor });
  return {
    onSlideActivate: slides.onActivate,
    destroy: () => {
      live.stopInput();
      prefs.stop();
      live.session.close();
      fit.stop();
    },
  };
}
