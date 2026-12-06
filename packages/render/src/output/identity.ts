// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { GENERATOR_NAME, RENDER_VERSION } from '../config/version';

/** Which tool and version built a page: the generator meta tag and the page data. */
export interface Identity {
  readonly name: string;
  readonly version: string;
}

/** Name and version of this renderer, for the generator meta tag. */
export const identity = (): Identity => ({ name: GENERATOR_NAME, version: RENDER_VERSION });
