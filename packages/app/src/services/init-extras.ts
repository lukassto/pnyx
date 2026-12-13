// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { skillDir } from '../clients/skill-dirs';
import { APP_DEFAULTS } from '../config/defaults';
import { BROWSER_INSTALL } from '../config/connect-defaults';
import type { Res } from '../errors';
import { conn } from '../messages/connect';
import type { ServeDeps } from '../ports';
import { detectInstall } from './install-method';
import { skillInstallService } from './skill-install';

/** Whether a step of init runs: `ask` asks in a terminal and otherwise does nothing. */
export type ExtraMode = 'yes' | 'no' | 'ask';

export interface SkillRun {
  readonly id: string;
  readonly label: string;
  readonly status: 'installed' | 'updated' | 'current' | 'none' | 'failed';
  readonly path: string;
  readonly detail: string;
}

export interface BrowserRun {
  /** `installed`, `present` (already there), `manual` (the commands are printed), `failed` or `declined`. */
  readonly status: 'installed' | 'present' | 'manual' | 'failed' | 'declined';
  readonly detail: string;
}

export interface ExtrasInput {
  readonly agents: readonly { readonly id: string; readonly label: string }[];
  readonly skill: ExtraMode;
  readonly browser: ExtraMode;
  readonly version: string;
  readonly yes: boolean;
}

export interface ExtrasOutput {
  readonly skill: readonly SkillRun[];
  readonly browser: BrowserRun | null;
}

type Deps = Pick<
  ServeDeps,
  'agents' | 'terminal' | 'system' | 'fs' | 'userHome' | 'skillSource' | 'browser'
>;

const wants = async (
  deps: Deps,
  mode: ExtraMode,
  question: string,
  input: ExtrasInput,
): Promise<boolean> =>
  mode === 'yes' ||
  (mode === 'ask' &&
    !input.yes &&
    deps.system.interactive() &&
    (await deps.terminal.confirm(question)));

async function installSkills(deps: Deps, input: ExtrasInput): Promise<SkillRun[]> {
  const known = input.agents.filter((a) => skillDir(a.id, 'user') !== undefined);
  const none = input.agents
    .filter((a) => !known.includes(a))
    .map((a): SkillRun => ({ ...a, status: 'none', path: '', detail: '' }));
  const labels = known.map((a) => a.label).join(', ');
  if (
    known.length === 0 ||
    !(await wants(deps, input.skill, conn('skillOffer', { labels }), input))
  )
    return none;
  const runs: SkillRun[] = [];
  for (const agent of known) {
    const result = await skillInstallService(deps, {
      agent: agent.id,
      scope: 'user',
      force: false,
      dryRun: false,
      version: input.version,
    });
    runs.push(
      result.ok
        ? {
            ...agent,
            status: result.value.status === 'dry-run' ? 'current' : result.value.status,
            path: result.value.path,
            detail: '',
          }
        : { ...agent, status: 'failed', path: '', detail: result.error[0]?.message ?? '' },
    );
  }
  return [...runs, ...none];
}

/**
 * The browser for render and lint. It is installed only for a global install of pnyx, where
 * `npm install --global` puts the package where pnyx finds it, and only after a yes. Anything else
 * prints the commands. Nothing runs without the person asking for it.
 */
async function installBrowser(deps: Deps, input: ExtrasInput): Promise<BrowserRun | null> {
  if (input.browser === 'no') return null;
  // Asked only in a terminal: without one the answer would be a silent no, and a hint is noise.
  if (input.browser === 'ask' && (input.yes || !deps.system.interactive())) return null;
  const probe = await deps.browser.probe();
  if (probe.playwright && probe.chromium) return { status: 'present', detail: '' };
  const global = detectInstall(deps.system.scriptPath(), deps.fs.root, []).method === 'global';
  if (!global) return { status: 'manual', detail: '' };
  if (!(await wants(deps, input.browser, conn('browserOffer'), input)))
    return { status: 'declined', detail: '' };
  const C = APP_DEFAULTS.connect;
  const steps = [
    ['npm', 'install', '--global', BROWSER_INSTALL.package],
    [BROWSER_INSTALL.binary, 'install', 'chromium'],
  ];
  for (const argv of steps) {
    const result = await deps.agents.run(argv, C.browserInstallTimeoutMs);
    if (result.shim === true) return { status: 'manual', detail: '' };
    if (result.code !== 0)
      return {
        status: 'failed',
        detail: `${argv.join(' ')}: ${(result.stderr || result.stdout).trim().split('\n')[0] ?? ''}`,
      };
  }
  return { status: 'installed', detail: '' };
}

/** The optional steps of `pnyx init` after the agents are connected: the skill and the browser. */
export async function initExtrasService(
  deps: Deps,
  input: ExtrasInput,
): Promise<Res<ExtrasOutput>> {
  const skill = await installSkills(deps, input);
  return ok({ skill, browser: await installBrowser(deps, input) });
}
