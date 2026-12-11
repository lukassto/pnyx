// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { OptionDef } from '../commands/types';

/** `--aspect`, for the commands that render a deck. */
export const ASPECT_OPTION: OptionDef = {
  name: 'aspect',
  type: 'string',
  value: 'shape',
  summary:
    'Stage shape: 16:9, 16:10, 4:3 or fill (the stage takes the shape of the browser window). Overrides the deck and the theme.',
};

/** `--size`, for the commands that export a picture of each slide. */
export const SIZE_OPTION: OptionDef = {
  name: 'size',
  type: 'string',
  value: 'w,h',
  summary:
    'Window size a fill deck exports at, such as 2560,1080. Default 1920,1080. A fixed shape keeps its own size.',
};
