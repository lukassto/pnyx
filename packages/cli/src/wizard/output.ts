// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { APP_DEFAULTS, handoffPrompt } from '@pnyx/app';
import { wiz } from '../messages/wizard';
import type { WizardKey } from '../messages/wizard';
import type { Style } from '../term/style';
import { pad } from '../term/style';
import { findAgent, launchArgv } from './agents';
import { commandLine } from './prompt';
import { box } from '../term/blocks';
import { gutter } from './render-parts';
import type { WizardResult } from './types';

const W = CLI_DEFAULTS.wizard;
const F = APP_DEFAULTS.files;

const describe = (name: string, r: Pick<WizardResult, 'request' | 'title'>): WizardKey =>
  name === F.deck
    ? r.request !== '' || r.title !== ''
      ? 'fileDeck'
      : 'fileDeckPlain'
    : ((
        {
          [F.config]: 'fileConfig',
          [F.agents]: 'fileAgents',
          [F.gitignore]: 'fileGitignore',
          [`${F.assetsDir}/`]: 'fileAssets',
        } as Record<string, WizardKey>
      )[name] ?? 'fileOther');

/** Files shown to the person: the assets keep-file stands for its folder, template extras are folded. */
function shownFiles(
  names: readonly string[],
  r: Pick<WizardResult, 'request' | 'title'>,
): [string, string][] {
  const out = new Map<string, string>();
  for (const n of names) {
    const shown = n.startsWith(`${F.assetsDir}/`) ? `${F.assetsDir}/` : n;
    if (!out.has(shown)) out.set(shown, wiz(describe(shown, r)));
  }
  return [...out];
}

/** The block of created files, at time `t` ms of the animation: a spinner for two ticks, then a check. */
export function progressLines(
  s: Style,
  r: WizardResult,
  names: readonly string[],
  t = Number.POSITIVE_INFINITY,
): string[] {
  const files = shownFiles(names, r);
  const done = t >= W.lineMs * files.length;
  const name = r.dir.split('/').filter(Boolean).pop() ?? r.dir;
  const lines = [
    `${gutter}${s.bold(wiz(done ? 'progressCreated' : 'progressCreating', { name }))}`,
  ];
  files.forEach(([file, why], i) => {
    const age = t - i * W.lineMs;
    if (age < 0) lines.push('');
    else {
      const mark =
        age >= W.lineMs
          ? s.mint(s.g.ok)
          : s.mint(s.g.spinner[Math.floor(age / W.spinMs) % s.g.spinner.length] ?? '');
      lines.push(`${gutter}${mark} ${pad(file, W.filePad)}${s.dim(why)}`);
    }
  });
  return lines;
}

/** Breaks a text at spaces into lines of at most `width` characters. */
function wrapWords(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line !== '' && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else line = line === '' ? word : `${line} ${word}`;
  }
  return line === '' ? lines : [...lines, line];
}

export interface EndOptions {
  /** The agent is started right after these lines. */
  readonly handoff: boolean;
  readonly platform: string;
  /** The prompt was put on the clipboard. */
  readonly copied: boolean;
  /** Draw the Next block in a box: only on a terminal, a pipe gets plain lines. */
  readonly boxed?: boolean;
}

/** The Next block in a rounded box with its head as the title, indented like the rest. */
function boxNext(s: Style, lines: readonly string[]): string[] {
  const [, ...body] = lines.map((l) => l.slice(gutter.length));
  return box({ s, width: W.maxCols - gutter.length }, body, wiz('nextHead')).map(
    (l) => `${gutter}${l}`,
  );
}

/** The lines after the progress block: the hand-over line or the Next block, and the closing line. */
export function endLines(s: Style, r: WizardResult, o: EndOptions): string[] {
  const agent = r.agent === undefined ? undefined : findAgent(r.agent);
  const argv = agent === undefined ? null : launchArgv(agent, handoffPrompt());
  const cmd = (text: string): string => `${gutter}  ${s.mint(text)}`;
  const note = (text: string): string => `${gutter}${s.dim(text)}`;
  const out = [''];
  if (agent !== undefined && argv !== null && o.handoff) {
    out.push(
      `${gutter}${s.bold(wiz('handingOver', { agent: agent.label }))}`,
      note(wiz('handoverRuns', { dir: r.dir })),
      cmd(commandLine(argv, o.platform)),
    );
  } else {
    const start = out.length;
    out.push(`${gutter}${s.bold(wiz('nextHead'))}`);
    if (r.dir !== '.') out.push(cmd(commandLine(['cd', r.dir], o.platform)));
    if (agent !== undefined && argv !== null) {
      out.push(cmd(commandLine(argv, o.platform)), note(wiz('nextStarts', { agent: agent.label })));
    } else if (agent !== undefined) {
      out.push(
        cmd(agent.bin),
        note(wiz('nextPaste', { agent: agent.label })),
        cmd(commandLine([handoffPrompt()], o.platform)),
        note(wiz('nextPromptNote')),
      );
    } else {
      out.push(note(wiz('nextOpen')), ...wrapWords(handoffPrompt(), W.maxCols - 6).map(cmd));
      out.push(note(wiz(o.copied ? 'nextCopied' : 'nextPromptNote')));
    }
    if (o.boxed === true) out.push(...boxNext(s, out.splice(start)));
    out.push('', note(wiz('connectHint')));
  }
  out.push('', note(wiz('closing')), '');
  return out;
}
