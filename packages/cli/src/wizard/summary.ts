// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { APP_DEFAULTS } from '@pnyx/app';
import { wiz } from '../messages/wizard';
import type { WizardKey } from '../messages/wizard';
import type { Style } from '../term/style';
import { pad } from '../term/style';
import { findAgent, launchArgv } from './agents';
import { box } from '../term/blocks';
import { gutter, hint } from './render-parts';
import { lookLabel } from './step-look';
import type { WizardResult } from './types';

const W = CLI_DEFAULTS.wizard;

/** The files a new project has, with a short reason each. */
function projectFiles(r: Pick<WizardResult, 'request' | 'title'>): [string, WizardKey][] {
  const f = APP_DEFAULTS.files;
  return [
    [f.deck, r.request !== '' || r.title !== '' ? 'fileDeck' : 'fileDeckPlain'],
    [f.config, 'fileConfig'],
    [f.agents, 'fileAgents'],
    [f.gitignore, 'fileGitignore'],
    [`${f.assetsDir}/`, 'fileAssets'],
  ];
}

export const requestLine = (text: string): string => {
  const first = text.split('\n').find((l) => l.trim() !== '') ?? '';
  return first + (text.trim().includes('\n') ? ' …' : '');
};

/** "Ready when you are": the answers on one screen. */
export function summaryLines(s: Style, r: WizardResult, launchable: boolean): string[] {
  const names = projectFiles(r).map(([n]) => n);
  const half = Math.ceil(names.length / 2);
  const sep = ` ${s.g.dot} `;
  const files = [names.slice(0, half).join(sep), names.slice(half).join(sep)];
  const agent = r.agent === undefined ? undefined : findAgent(r.agent);
  const starts = launchable && agent !== undefined && launchArgv(agent, '') !== null;
  const rows: [string, string][] = [
    [wiz('sumFolder'), r.dir],
    [wiz('sumTitle'), r.title === '' ? s.dim(wiz('leftToAgent')) : r.title],
    [wiz('sumRequest'), r.request === '' ? s.dim(wiz('leftOpen')) : requestLine(r.request)],
    [wiz('sumLook'), lookLabel(r.look)],
    ...(starts
      ? ([[wiz('sumBuilder'), agent.label + s.dim(wiz('sumOpens'))]] as [string, string][])
      : []),
    [wiz('sumCreates'), s.dim(files[0] ?? '')],
    ...(files[1] === '' ? [] : ([['', s.dim(files[1] ?? '')]] as [string, string][])),
  ];
  const body = rows.map(([a, b]) => `${s.dim(pad(a, W.summaryPad))}${b}`);
  return [
    ...box({ s, width: W.maxCols - gutter.length }, body, wiz('summaryHead')).map(
      (l) => `${gutter}${l}`,
    ),
    '',
    hint(s, wiz(starts ? 'summaryHintStart' : 'summaryHintCreate')),
  ];
}
