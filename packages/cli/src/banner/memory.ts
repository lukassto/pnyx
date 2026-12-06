// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import type { FsPort } from '@pnyx/app';

export interface BannerMemory {
  /** True until `markShown` has written the marker. Without a state folder it is false: the banner then never animates. */
  isFirstRun(): Promise<boolean>;
  /** Remembers that the animated banner was shown. Failures are ignored: a banner is not worth an error. */
  markShown(): Promise<void>;
}

/** Remembers in the per-user state folder that the animation has played once on this machine. */
export function createBannerMemory(fs: FsPort | undefined): BannerMemory {
  const file = CLI_DEFAULTS.banner.markerFile;
  return {
    isFirstRun: async () => fs !== undefined && !(await fs.exists(file)),
    markShown: async () => {
      if (fs === undefined) return;
      try {
        await fs.writeText(file, '');
      } catch {
        // Read-only home or a full disk: the animation plays again next time, nothing more.
      }
    },
  };
}
