// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FsPort } from '@pnyx/app';
import type { TermCaps } from '../term/caps';
import { decideBanner } from './decide';
import { showBanner } from './play';
import type { BannerIo } from './play';
import { createSessionMemory, sessionKey } from './session';
import type { BannerPlan } from './types';

export interface GateInput {
  readonly env: (name: string) => string | undefined;
  readonly caps: TermCaps;
  readonly flags: { readonly json: boolean; readonly quiet: boolean; readonly noBanner: boolean };
  readonly agentSession: boolean;
  readonly io: BannerIo;
  readonly now: () => number;
  readonly version: string;
  readonly signal: AbortSignal;
}

/** The one place a banner is printed from. `pnyx`, `pnyx new` and `pnyx init` call it, nothing else. */
export interface BannerGate {
  /** Prints the banner when the rules allow it, with `hint` as its third row. `state` is the user state folder. */
  show(hint: string, state: FsPort | undefined): Promise<BannerPlan>;
  /** Whether this run printed a banner or its header line. */
  shown(): boolean;
}

/** Created once per run, so a second call in the same run never prints a second banner. */
export function createBannerGate(i: GateInput): BannerGate {
  let printed = false;
  let asked = false;
  return {
    async show(hint, state) {
      const memory = createSessionMemory(state);
      const session = sessionKey(i.env);
      const plan = decideBanner({
        env: i.env,
        caps: i.caps,
        flags: i.flags,
        agentSession: i.agentSession,
        shownInRun: asked,
        last: asked ? undefined : await memory.read(),
        session,
        now: i.now(),
      });
      asked = true;
      if (plan.kind === 'none') return plan;
      await showBanner(i.io, plan, { version: i.version, hint }, i.signal);
      printed = true;
      await memory.write({ key: session, at: i.now() });
      return plan;
    },
    shown: () => printed,
  };
}
