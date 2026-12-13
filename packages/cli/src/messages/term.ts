// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from '@pnyx/app';
import type { Params } from '@pnyx/app';

/** The words of the terminal renderer: run times, problem blocks, summaries, the dev screen and its keys. */
const TERM = {
  warningLabel: 'warning',
  elapsedMs: '{ms}ms',
  elapsedS: '{s}s',
  elapsedM: '{m}m {s}s',
  problemCode: '{code}',
  moreProblems: '{count} more, run {command} to see all',
  nextHead: 'Next',
  checksPassed: '{count} checks passed',
  devReady: 'ready in {ms}',
  devBuilt: 'built in {ms}',
  devRebuilt: 'rebuilt in {ms}',
  devFailed: 'build failed, the last good build stays up',
  devFindings: '{count} findings',
  devFindingsHint: 'l lists them',
  devNoFindings: 'no findings',
  devOpened: 'opened the {page}',
  devOpenFailed: 'could not open the {page}: {detail}',
  devCleared: 'cleared',
  pageDeck: 'deck',
  pagePresenter: 'presenter',
  labelDeck: 'Deck',
  labelPresenter: 'Presenter',
  labelClicker: 'Clicker',
  keyDeck: 'deck',
  keyPresenter: 'presenter',
  keyFindings: 'findings',
  keyClear: 'clear',
  keyQuit: 'quit',
  serveHead: 'serving {dir}',
  bannerHome: 'Run pnyx new to start a deck, pnyx help <command> for one command.',
  bannerNew: 'A few questions, then your agent builds the deck. Esc goes back.',
  bannerInit: 'Connects the coding agents on this machine to pnyx, once.',
} as const;

export type TermKey = keyof typeof TERM;

export const term = (key: TermKey, params?: Params): string => fill(TERM[key], params);
