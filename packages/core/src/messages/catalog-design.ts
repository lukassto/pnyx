// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { DesignCode } from './codes';

/** Messages for layers, slide numbers, motion and the flows of `steps`. */
export const DESIGN_MESSAGES: Record<DesignCode, MessageEntry> = {
  E_SCHEMA_LAYER_IMAGE: {
    message: 'The layer "{src}" is not a picture file.',
    fix: 'Use a PNG, JPEG, WebP, GIF or SVG file from the deck or theme folder.',
  },
  E_SCHEMA_LAYER_TYPE: {
    message: 'The layer names the slide type "{name}", which does not exist.',
    fix: 'Use "all", "content" or slide types from: {types}.',
  },
  E_SCHEMA_SLIDE_NUMBER_FORMAT: {
    message: 'The slide number format can only hold plain text and the tokens {tokens} in braces.',
    fix: 'Write it like "{n} / {total}", with at least {n} or {nn}, or use true for that format.',
  },
  E_SCHEMA_STEPS_CYCLE_WORDS: {
    message: 'A ring card fits about {max} words, step {step} has {count}.',
    fix: 'Shorten the text to {max} words, or use flow: line, and check the render for overflow.',
  },
  E_SCHEMA_STEPS_DRIVE: {
    message:
      'drive, interval or repeat change nothing here: drive moves the light of animate: pulse or travel, interval and repeat time drive: auto.',
    fix: 'Add animate: pulse or travel, set drive: auto for interval and repeat, or remove them.',
  },
  E_SCHEMA_STEPS_TWO_DRIVERS: {
    message: 'drive: auto and build: items would both move this slide.',
    fix: 'Use drive: click to light one step per key press, or remove build: items.',
  },
  E_SCHEMA_STEPS_CYCLE_COMMAND: {
    message: 'Step {step} has a command, and the cards of a ring have no room for one.',
    fix: 'Use flow: line for steps with commands, or move the command into the notes.',
  },
  E_SCHEMA_STEPS_COMMAND_LINES: {
    message:
      'The command of step {step} has {count} lines, and with {steps} steps a command fits {max}.',
    fix: 'Keep the command to {max} lines, use fewer steps, or move the rest into the notes.',
  },
  E_RENDER_LAYER_UNSAFE: {
    message: 'The layer "{src}" is an SVG with scripts, event handlers or links to other files.',
    fix: 'Export the drawing as a plain SVG with shapes only, or as a PNG.',
  },
  E_RENDER_LAYER_STRONG: {
    message:
      'The layer "{src}" sits at opacity {opacity} behind text with no scrim, so the text can be hard to read.',
    fix: 'Lower the opacity, add a scrim of at least {scrim}, or place the layer in a corner.',
  },
};
