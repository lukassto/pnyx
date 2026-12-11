// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Res } from '@pnyx/app';
import { dirname, extname, failWith, fill, join, STDOUT_PATH } from '@pnyx/app';
import { cliFailWith } from '../problems';
import { ui } from '../messages/ui';
import type { UiKey } from '../messages/ui';
import type { Rich } from '../term/result';
import type { CommandContext } from './types';

/** The deck argument, or the deck of the settings. */
export function deckPath(ctx: CommandContext, index = 0): Res<string> {
  const rel = ctx.rel(ctx.arg(index));
  return rel.ok ? ok(rel.value ?? ctx.settings.deck) : rel;
}

/** Whether `-o -` was given and can be honoured: a text or PDF export of one file, without --json. */
export function wantsStdout(ctx: CommandContext, name: string): Res<boolean> {
  if (ctx.str(name) !== STDOUT_PATH) return ok(false);
  return ctx.json
    ? cliFailWith('E_CLI_USAGE_STDOUT_UNSUPPORTED', { command: ctx.command })
    : ok(true);
}

/** A path flag relative to the working folder, or the fallback relative to the project. */
export function pathFlag(ctx: CommandContext, name: string, fallback: string): Res<string> {
  // "-" would otherwise create a file with that name.
  if (ctx.str(name) === STDOUT_PATH)
    return cliFailWith('E_CLI_USAGE_STDOUT_UNSUPPORTED', { command: ctx.command });
  const rel = ctx.rel(ctx.str(name));
  return rel.ok ? ok(rel.value ?? fallback) : rel;
}

export const say = (key: UiKey, params: Record<string, string | number> = {}): string =>
  fill(ui(key), params);

/** A result line for the terminal: the sentence without its full stop, with the steps to run next. */
export function richOf(title: string, extra: Omit<Rich, 'title'> = {}): Rich {
  const bare = (t: string): string => t.replace(/\.$/, '');
  return { ...extra, title: bare(title), ...(extra.next ? { next: extra.next.map(bare) } : {}) };
}

/** Splits `key=value` pairs from repeated flags. */
export function pairs(items: readonly string[], option: string): Res<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const item of items) {
    const at = item.indexOf('=');
    if (at < 1)
      return failWith('E_CLI_USAGE_BAD_VALUE', {
        value: item,
        option: `--${option}`,
        expected: 'Use key=value.',
      });
    out[item.slice(0, at)] = item.slice(at + 1);
  }
  return ok(out);
}

export function portFlag(ctx: CommandContext): Res<number> {
  const raw = ctx.str('port');
  if (raw === undefined) return ok(ctx.settings.port);
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 65_535)
    return failWith('E_CLI_USAGE_BAD_VALUE', {
      value: raw,
      option: '--port',
      expected: 'Use a port number from 1 to 65535.',
    });
  return ok(n);
}

/**
 * The build folder. With an explicit deck argument it sits beside that deck, so
 * `pnyx build examples/starter` does not write into the working folder. Otherwise it is the setting.
 */
export function outputDir(ctx: CommandContext, deck: string): string {
  if (ctx.arg(0) === undefined) return ctx.settings.output;
  const folder = extname(deck) === '.md' ? dirname(deck) : deck;
  return join(folder, ctx.settings.output);
}

/** A flag whose value is one of a fixed list, or the fallback when the flag is absent. */
export function choiceFlag<T extends string>(
  ctx: CommandContext,
  name: string,
  allowed: readonly T[],
  fallback: T,
): Res<T> {
  const raw = ctx.str(name);
  if (raw === undefined) return ok(fallback);
  const hit = allowed.find((a) => a === raw);
  return hit === undefined
    ? failWith('E_CLI_USAGE_BAD_VALUE', {
        value: raw,
        option: `--${name}`,
        expected: `Use one of: ${allowed.join(', ')}.`,
      })
    : ok(hit);
}

/** An integer flag inside a range, or the fallback when the flag is absent. */
export function intFlag(
  ctx: CommandContext,
  name: string,
  range: { min: number; max: number },
  fallback: number | undefined,
): Res<number | undefined> {
  const raw = ctx.str(name);
  if (raw === undefined) return ok(fallback);
  const n = Number(raw);
  return Number.isInteger(n) && n >= range.min && n <= range.max
    ? ok(n)
    : failWith('E_CLI_USAGE_BAD_VALUE', {
        value: raw,
        option: `--${name}`,
        expected: `Use a whole number from ${range.min} to ${range.max}.`,
      });
}

/** A flag with two whole numbers, such as `1920,0`, or undefined when the flag is absent. */
export function pairFlag(
  ctx: CommandContext,
  name: string,
  range: { min: number; max: number },
): Res<readonly [number, number] | undefined> {
  const raw = ctx.str(name);
  if (raw === undefined) return ok(undefined);
  const parts = raw.split(',').map((part) => (/^-?\d+$/.test(part.trim()) ? Number(part) : NaN));
  const [a, b] = parts;
  if (
    parts.length !== 2 ||
    a === undefined ||
    b === undefined ||
    ![a, b].every((n) => n >= range.min && n <= range.max)
  )
    return failWith('E_CLI_USAGE_BAD_VALUE', {
      value: raw,
      option: `--${name}`,
      expected: `Use two whole numbers from ${range.min} to ${range.max} separated by a comma, for example 1920,0.`,
    });
  return ok([a, b]);
}

/** The stage shapes `--aspect` takes. */
const ASPECTS = ['fill', '16:9', '16:10', '4:3'] as const;

/** Bounds of `--size`, so a typo cannot ask the browser for a giant page. */
const SIZE_RANGE = { min: 320, max: 7680 } as const;

/** Bounds of `--scale`, the same as `typeScale` in the deck format. */
const SCALE_RANGE = { min: 0.75, max: 1.333 } as const;

/** `--scale` as a number in its range, or the config value when the flag is absent. */
function scaleFlag(ctx: CommandContext): Res<number | undefined> {
  const raw = ctx.str('scale');
  if (raw === undefined) return ok(ctx.settings.typeScale);
  const n = Number(raw);
  return Number.isFinite(n) && n >= SCALE_RANGE.min && n <= SCALE_RANGE.max
    ? ok(n)
    : failWith('E_CLI_USAGE_BAD_VALUE', {
        value: raw,
        option: '--scale',
        expected: `Use a number from ${SCALE_RANGE.min} to ${SCALE_RANGE.max}, such as 1.3 for a large room.`,
      });
}

/**
 * `--aspect`, `--scale` (or `aspect` and `typeScale` in the config) and `--size` as build options,
 * without the keys of what is absent.
 */
export function stageFlags(
  ctx: CommandContext,
  withSize = true,
): Res<{
  aspect?: (typeof ASPECTS)[number];
  size?: { w: number; h: number };
  typeScale?: number;
}> {
  const aspect =
    ctx.str('aspect') === undefined
      ? ok(ctx.settings.aspect)
      : choiceFlag(ctx, 'aspect', ASPECTS, 'fill');
  if (!aspect.ok) return aspect;
  const size = withSize ? pairFlag(ctx, 'size', SIZE_RANGE) : ok(undefined);
  if (!size.ok) return size;
  const scale = scaleFlag(ctx);
  if (!scale.ok) return scale;
  return ok({
    ...(aspect.value === undefined ? {} : { aspect: aspect.value }),
    ...(size.value === undefined ? {} : { size: { w: size.value[0], h: size.value[1] } }),
    ...(scale.value === undefined ? {} : { typeScale: scale.value }),
  });
}
