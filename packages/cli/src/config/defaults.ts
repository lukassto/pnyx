// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { BANNER_DEFAULTS, TERM_DEFAULTS } from './banner-defaults';
import { WIZARD_DEFAULTS } from './wizard-defaults';
import {
  ENV_CLICKER,
  ENV_FILES,
  ENV_HOSTS,
  ENV_ISSUES_URL,
  ENV_OPEN_GRACE_MS,
  ENV_SHUTDOWN_GRACE_MS,
  ENV_WATCH_DEBOUNCE_MS,
  LOOK_CLICKER,
} from './generated';

/** Defaults of the command line itself: exit codes, terminal look, wizard, watcher and the phone clicker. */
export const CLI_DEFAULTS = {
  /** The phone clicker page. */
  clicker: {
    minTargetPx: 64,
    nextHeightPx: 160,
    toastMs: ENV_CLICKER.toastMs,
    /** Browser theme colour of the phone page, the dark ground of its stylesheet. */
    themeColour: LOOK_CLICKER.ground,
    /** Colours of the phone page stylesheet. */
    colour: LOOK_CLICKER,
    /** Time against plan counts as on pace inside this many seconds. */
    paceToleranceSec: 30,
    baseBackoffMs: ENV_CLICKER.baseBackoffMs,
    maxBackoffMs: ENV_CLICKER.maxBackoffMs,
    /** The notes page reloads this long after the toast, and the pace display ticks this often. */
    reloadDelayMs: ENV_CLICKER.reloadDelayMs,
    tickMs: ENV_CLICKER.tickMs,
  },
  /** Setting this to anything but 0 turns on stack traces, like --verbose. */
  verboseEnv: 'PNYX_VERBOSE',
  issuesUrl: ENV_ISSUES_URL,
  /** Did-you-mean: the largest edit distance that still counts as a typo. */
  suggest: { maxDistance: 2 },
  exit: { ok: 0, failure: 1, usage: 2, invalid: 3, environment: 4, security: 5 },
  /** After SIGINT or SIGTERM, commands get this long to stop on their own before the process exits. */
  shutdownGraceMs: ENV_SHUTDOWN_GRACE_MS,
  env: { prefix: 'PNYX_', noColor: 'NO_COLOR' },
  term: TERM_DEFAULTS,
  /** The conversational `pnyx new`. Sizes in characters and rows, times in ms. */
  wizard: WIZARD_DEFAULTS,
  banner: BANNER_DEFAULTS,
  watch: {
    debounceMs: ENV_WATCH_DEBOUNCE_MS,
    ignore: [ENV_FILES.depsDir, ENV_FILES.gitDir, ENV_FILES.outputDir, ENV_FILES.stateDir],
  },
  /** How long `dev --open` waits for the opener to report that it cannot start. */
  open: { graceMs: ENV_OPEN_GRACE_MS },
  /** Names accepted for --host: both reach the loopback server. */
  hosts: [ENV_HOSTS.loopback, ENV_HOSTS.name],
} as const;

export type ExitCode = (typeof CLI_DEFAULTS.exit)[keyof typeof CLI_DEFAULTS.exit];
