// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createBannerMemory, decideBanner, showBanner } from '../banner';
import { CLI_DEFAULTS } from '../config/defaults';
import { agentSessionOf } from '@pnyx/app';
import { helpFor } from './help';
import type { Host } from './host';

/** `pnyx` with no arguments: the banner when allowed, then the grouped command list. */
export async function showHome(
  host: Host,
  argv: readonly string[],
  color: boolean,
): Promise<number> {
  const deps = host.createDeps(host.cwd, {
    write: (t) => {
      host.stderr(t);
    },
    color,
    quiet: true,
  });
  const env = (n: string): string | undefined => host.env(n);
  const memory = createBannerMemory(deps.userState);
  const plan = decideBanner({
    env,
    terminal: deps.system.terminal(),
    flags: {
      json: argv.includes('--json'),
      quiet: argv.includes('--quiet') || argv.includes('-q'),
      noBanner: argv.includes('--no-banner'),
    },
    agentSession: agentSessionOf(env) !== undefined,
    firstRun: await memory.isFirstRun(),
  });
  if (plan.show && deps.wizard !== undefined) {
    await showBanner(deps.wizard.io, plan, host.version, host.signal);
    if (plan.animate) await memory.markShown();
  }
  host.stdout(helpFor(undefined, host.version));
  return CLI_DEFAULTS.exit.ok;
}
