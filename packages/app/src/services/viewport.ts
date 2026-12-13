// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '../errors';
import type { Res } from '../errors';

/** The browser window of a slide image. A missing side follows the aspect ratio of the deck. */
export interface Viewport {
  readonly width?: number;
  readonly height?: number;
}

/** Smallest and largest side in pixels: below it text is unreadable, above it a browser balks. */
export const VIEWPORT_LIMITS = { min: 100, max: 7680 } as const;

const SIZE = /^\s*(\d+)\s*[xX]\s*(\d+)\s*$/;
const SIDE = /^\s*(\d+)\s*$/;

const inRange = (n: number): boolean => n >= VIEWPORT_LIMITS.min && n <= VIEWPORT_LIMITS.max;

const invalid = (value: string): Res<never> =>
  failWith('E_CLI_SIZE_INVALID', { value, ...VIEWPORT_LIMITS });

function side(value: string | undefined): Res<number | undefined> {
  if (value === undefined) return ok(undefined);
  const n = Number(SIDE.exec(value)?.[1]);
  return Number.isInteger(n) && inRange(n) ? ok(n) : invalid(value);
}

/**
 * Reads `--size 1280x720` or `--width` and `--height`. Size and a single side together are a
 * contradiction, so they are refused instead of one silently winning.
 */
export function parseViewport(input: {
  size?: string | undefined;
  width?: string | undefined;
  height?: string | undefined;
}): Res<Viewport | undefined> {
  const { size } = input;
  if (size !== undefined) {
    const m = SIZE.exec(size);
    const width = Number(m?.[1]);
    const height = Number(m?.[2]);
    if (m === null || !inRange(width) || !inRange(height)) return invalid(size);
    if (input.width !== undefined || input.height !== undefined) return invalid(size);
    return ok({ width, height });
  }
  const width = side(input.width);
  if (!width.ok) return width;
  const height = side(input.height);
  if (!height.ok) return height;
  if (width.value === undefined && height.value === undefined) return ok(undefined);
  return ok({
    ...(width.value === undefined ? {} : { width: width.value }),
    ...(height.value === undefined ? {} : { height: height.value }),
  });
}

/** Fills the missing side from the deck's own stage size, so the slide is never cut or stretched. */
export function resolveViewport(
  wanted: Viewport | undefined,
  stage: { width: number; height: number },
): { width: number; height: number } {
  const { width, height } = wanted ?? {};
  if (width !== undefined && height !== undefined) return { width, height };
  if (width !== undefined)
    return { width, height: Math.round((width * stage.height) / stage.width) };
  if (height !== undefined)
    return { width: Math.round((height * stage.width) / stage.height), height };
  return stage;
}
