// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { addCustom } from './primitives';

const NUM = String.raw`-?\d{1,3}(?:\.\d{1,3})?(?:%|deg)?`;
const HEX = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const FUNC = new RegExp(
  String.raw`^(?:rgba?|hsla?)\(\s*${NUM}(?:\s*,\s*${NUM}){2}(?:\s*,\s*${NUM})?\s*\)$|` +
    String.raw`^(?:rgba?|hsla?)\(\s*${NUM}(?:\s+${NUM}){2}(?:\s*\/\s*${NUM})?\s*\)$`,
);
const LENGTH = /^(?:0|\d{1,3}(?:\.\d{1,3})?(?:rem|em|px))$/;
const FONT = /^[A-Za-z0-9][A-Za-z0-9 -]{0,39}$/;

/** A hex or functional colour. */
export const color = z
  .string()
  .max(DEFAULTS.theme.maxLength)
  .superRefine((value, ctx) => {
    if (!HEX.test(value) && !FUNC.test(value)) addCustom(ctx, 'E_SCHEMA_INVALID_COLOR');
  });

/** A short CSS length in rem, em or px. */
export const length = z
  .string()
  .max(DEFAULTS.theme.maxLength)
  .superRefine((value, ctx) => {
    if (!LENGTH.test(value)) addCustom(ctx, 'E_SCHEMA_INVALID_LENGTH');
  });

/** A font family name made of plain characters. */
export const fontName = z
  .string()
  .min(1)
  .max(40)
  .superRefine((value, ctx) => {
    if (!FONT.test(value)) addCustom(ctx, 'E_SCHEMA_INVALID_FONT');
  });
