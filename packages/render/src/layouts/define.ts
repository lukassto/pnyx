// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Slide, SlideType } from '@pnyx/core';
import type { Html } from '../html/safe';
import type { LayoutContext } from './context';
import type { Layout } from './registry';

type SlideOf<T extends SlideType> = Extract<Slide, { type: T }>;

interface Definition<T extends SlideType> {
  fields: readonly string[];
  css: string;
  render(slide: SlideOf<T>, ctx: LayoutContext): Html;
}

/** Builds a built-in layout with a typed render function. */
export function defineLayout<T extends SlideType>(type: T, definition: Definition<T>): Layout {
  return {
    type,
    fields: definition.fields,
    css: definition.css,
    render: (slide, ctx) => {
      if (slide.type !== type)
        throw new Error(`Layout "${type}" cannot render a "${slide.type}" slide.`);
      return definition.render(slide as SlideOf<T>, ctx);
    },
  };
}
