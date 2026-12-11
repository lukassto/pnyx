// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { term as say } from '../messages/term';
import type { Term } from '../term/term';
import { helpFor } from './help';
import type { Host } from './host';

/** `pnyx` with no arguments: the banner when allowed, then the grouped command list. */
export async function showHome(host: Host, term: Term, color: boolean): Promise<number> {
  const deps = host.createDeps(host.cwd, {
    write: (t) => {
      host.stderr(t);
    },
    color,
    quiet: true,
  });
  const plan = await term.banner.show(say('bannerHome'), deps.userState);
  const bold = (text: string): string => (term.caps.out.tty ? term.out.s.bold(text) : text);
  // The banner already names pnyx and its version, so help leaves its title out.
  host.stdout(helpFor(undefined, host.version, { head: bold, title: plan.kind === 'none' }));
  return CLI_DEFAULTS.exit.ok;
}
