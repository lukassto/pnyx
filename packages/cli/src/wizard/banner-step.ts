// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createBannerMemory, decideBanner, showBanner } from '../banner';
import type { BannerPlan } from '../banner';
import type { CommandContext } from '../commands/types';
import type { CliDeps } from '../cli/host';
import { agentSessionOf } from '@pnyx/app';

export interface BannerInput {
  readonly deps: CliDeps;
  readonly version: string;
  readonly flags: { readonly json: boolean; readonly quiet: boolean; readonly noBanner: boolean };
  readonly signal: AbortSignal;
}

/** Decides whether the logo shows (terminal, first run, no skip rule) and plays it. */
export async function bannerStep(i: BannerInput, agentSession: boolean): Promise<BannerPlan> {
  const { deps } = i;
  const env = (n: string): string | undefined => deps.system.env(n);
  const memory = createBannerMemory(deps.userState);
  const plan = decideBanner({
    env,
    terminal: deps.system.terminal(),
    flags: i.flags,
    agentSession,
    firstRun: await memory.isFirstRun(),
  });
  if (plan.show && deps.wizard !== undefined) {
    await showBanner(deps.wizard.io, plan, i.version, i.signal);
    if (plan.animate) await memory.markShown();
  }
  return plan;
}

/** The banner of `pnyx init`, with the flags of the command. The same skip rules as `pnyx new`. */
export async function initBanner(ctx: CommandContext): Promise<BannerPlan> {
  return bannerStep(
    {
      deps: ctx.deps,
      version: ctx.version,
      flags: { json: ctx.json, quiet: ctx.flag('quiet'), noBanner: ctx.flag('no-banner') },
      signal: ctx.signal,
    },
    agentSessionOf((n) => ctx.deps.system.env(n)) !== undefined,
  );
}
