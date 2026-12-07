// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_WIZARD } from './generated';

/** The conversational `pnyx new`. Sizes in characters and rows, times in ms. */
export const WIZARD_DEFAULTS = {
  steps: 3,
  titleMax: 80,
  slugMax: 40,
  /** How many numbered folders (`talk-2`, `talk-3`) are looked at before giving up. */
  freeDirTries: 20,
  defaultDir: ENV_WIZARD.defaultDir,
  defaultTitle: 'Untitled talk',
  aspect: '16:9',
  /** Starter deck: short, so an agent can rewrite it. `--template talk` gives the longer skeleton. */
  starter: 'blank',
  indent: '  ',
  maxCols: 80,
  previewWidth: 36,
  lookRows: 11,
  requestRows: 7,
  labelPad: 8,
  itemPad: 22,
  filePad: 18,
  summaryPad: 9,
  /** Time per progress line, and how long the hand-over line stays readable before the agent starts. */
  lineMs: ENV_WIZARD.lineMs,
  spinMs: ENV_WIZARD.spinMs,
  handoverMs: ENV_WIZARD.handoverMs,
  cancelExit: 130,
  editorFile: ENV_WIZARD.editorFile,
  editorFallback: 'vi',
  editorFallbackWindows: 'notepad',
  spinner: ['▘', '▝', '▗', '▖'],
  /** Agent command lines to launch need the prompt as ONE argument. `null` means print only. */
  agents: [
    { id: 'claude-code', bin: 'claude', launch: [] },
    { id: 'codex', bin: 'codex', launch: [] },
    { id: 'gemini', bin: 'gemini', launch: ['-i'] },
    { id: 'hermes', bin: 'hermes', launch: null },
    { id: 'opencode', bin: 'opencode', launch: null },
  ],
  /** Clipboard tools in the order they are tried, per platform. Text goes to stdin. */
  clipboard: {
    darwin: [{ bin: 'pbcopy', args: [] }],
    win32: [{ bin: 'clip', args: [] }],
    linux: [
      { bin: 'wl-copy', args: [] },
      { bin: 'xclip', args: ['-selection', 'clipboard'] },
      { bin: 'xsel', args: ['--clipboard', '--input'] },
    ],
  },
} as const;
