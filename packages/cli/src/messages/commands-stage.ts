// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { OptionDef } from '../commands/types';

/** `--aspect`, for the commands that render a deck. */
export const ASPECT_OPTION: OptionDef = {
  name: 'aspect',
  type: 'string',
  value: 'shape',
  summary:
    'Stage shape: fill (the default, the slides fill the browser window), or 16:9, 16:10 and 4:3 for a fixed frame for older projectors or fixed-format exports. Overrides the deck, the theme and the config.',
};

/** `--size`, for the commands that export a picture of each slide. */
export const SIZE_OPTION: OptionDef = {
  name: 'size',
  type: 'string',
  value: 'w,h',
  summary:
    'Window size the export renders at, such as 3440,1440. Default 2560,1440. A fixed frame keeps its own size.',
};

/** `--scale`, for the commands that render a deck. */
export const SCALE_OPTION: OptionDef = {
  name: 'scale',
  type: 'string',
  value: 'n',
  summary:
    'Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Use 1.3 for a large room. Overrides the deck, the theme and the config.',
};
