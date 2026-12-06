// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { acceptServerTransport } from '../dom/transport-event';
import type { Env } from '../dom/env';
import { transportDeps } from '../dom/env';
import { maxBuild } from '../logic/hooks';
import { createSession } from '../logic/session';
import { createDrawOps } from '../logic/session-draw';
import type { Session } from '../logic/session-types';
import { stepsOf } from '../logic/steps';
import { selectTransports } from '../logic/transport';
import type { TbData } from '../types';

/** The slides from the template, their build steps and the sync session of the speaker page. */
export function createNotesSession(
  env: Env,
  data: TbData,
  tpl: HTMLTemplateElement,
): { slides: HTMLElement[]; builds: number[]; session: Session } {
  const slides = Array.from(tpl.content.querySelectorAll<HTMLElement>('.pnx-slide'));
  const builds = stepsOf(data.slides, (i) =>
    maxBuild(
      Array.from(slides[i]?.querySelectorAll('[data-build]') ?? [], (e) =>
        e.getAttribute('data-build'),
      ),
    ),
  );
  const session = createSession({
    draw: createDrawOps,
    deckId: data.deckId,
    id: env.randomId(),
    limits: { total: data.slides.length, steps: builds },
    clock: env.clock,
    transports: selectTransports(transportDeps(env), data.deckId),
  });
  acceptServerTransport(env, session);
  return { slides, builds, session };
}
