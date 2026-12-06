// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { expandComponentTags } from '@pnyx/core';
import type { TemplateHost } from '@pnyx/core';
import { inline } from '../html/inline';
import type { LayoutContext } from '../layouts/context';

/** Connects a layout template to the renderer: markdown, icons, deck images and components. */
export function createHost(
  ctx: LayoutContext,
  components: Readonly<Record<string, string>>,
): TemplateHost {
  return {
    md: (value) => inline(value, { breaks: true }),
    icon: (name) => ctx.icons.get(name),
    asset: (path) => ctx.image(path)?.url,
    partial: (name) => {
      const source = components[name];
      return source === undefined ? undefined : expandComponentTags(source);
    },
  };
}
