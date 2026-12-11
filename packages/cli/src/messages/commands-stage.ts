// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { OptionDef } from '../commands/types';

/** `--aspect`, for the commands that render a deck. */
export const ASPECT_OPTION: OptionDef = {
  name: 'aspect',
  type: 'string',
  value: 'shape',
  summary:
    'Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for older projectors and fixed-format exports. Overrides the deck, the theme and the config.',
};

/** `--size`, for the commands that export a picture of each slide. */
export const SIZE_OPTION: OptionDef = {
  name: 'size',
  type: 'string',
  value: 'w,h',
  summary:
    'Window size the export renders at, such as 2560,1080. Default 1920,1080. A fixed shape keeps its own size.',
};
