// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { APP_DEFAULTS } from '@pnyx/app';

const port = z.number().int().min(1).max(65_535);
const path = z.string().min(1).max(300);

/** `pnyx.config.yaml`. Strict: an unknown key is an error with a pointer to the key. */
export const ConfigSchema = z.strictObject({
  version: z
    .number()
    .int()
    .min(1)
    .max(1, {
      error: 'This config has a newer format than this pnyx reads (up to 1). Update pnyx.',
    })
    .describe('Format version of this file. Default: the current one.')
    .optional(),
  deck: path.describe('Path of the deck file, relative to the config file.').optional(),
  output: path.describe('Folder for the build output.').optional(),
  theme: path.describe('Built-in theme name or a theme file path. Overrides the deck.').optional(),
  aspect: z
    .enum(['fill', '16:9', '16:10', '4:3'])
    .describe(
      'Stage shape. Default fill: the slides fill the browser window. 16:9, 16:10 and 4:3 are for older projectors and fixed-format exports. Overrides the deck.',
    )
    .optional(),
  typeScale: z
    .number()
    .min(0.75)
    .max(1.333)
    .describe(
      'Text and layout size on the fill stage, 0.75 to 1.333. Default 1. Raise it to 1.3 for a large room. Overrides the deck.',
    )
    .optional(),
  singleFile: z.boolean().describe('Build one self-contained page.').optional(),
  author: z
    .string()
    .min(1)
    .max(200)
    .describe('Author name for the metadata of exported PDF and PowerPoint files.')
    .optional(),
  keywords: z
    .array(z.string().min(1).max(100))
    .max(30)
    .describe('Keywords for the metadata of exported PDF files.')
    .optional(),
  templatesDir: path.describe('Folder of project templates.').optional(),
  watermark: z.boolean().describe('Draw the pnyx mark on every slide. Default true.').optional(),
  lint: z
    .boolean()
    .describe('Run the lint on build and dev. Default true. False is the same as --no-lint.')
    .optional(),
  network: z
    .strictObject({
      accept: z
        .array(z.string().min(1).max(300))
        .max(20)
        .describe(
          'Hosts a deck may load content from: youtube, vimeo or exact origins such as https://example.org. A project config file may name the presets only. No wildcards. Default: none.',
        )
        .optional(),
    })
    .optional(),
  trust: z
    .strictObject({
      default: z
        .enum(['strict', 'extended', 'custom'])
        .describe(
          'Free mode: the trust level every deck builds at without its own grant, and the highest one a deck may ask for. A project config file may set strict or extended only. Default: none, each deck uses its own trust field.',
        )
        .optional(),
    })
    .optional(),
  serve: z
    .strictObject({
      port: port.describe('Port of dev and serve.').optional(),
      lan: z.boolean().describe('Listen on the network. Needs care.').optional(),
    })
    .optional(),
  export: z
    .strictObject({
      withSteps: z.boolean().describe('One PDF page per build step.').optional(),
      notes: z.boolean().describe('Speaker notes as PDF annotations.').optional(),
      outline: z.boolean().describe('PDF outline from the slide titles.').optional(),
    })
    .optional(),
});

export type Config = z.output<typeof ConfigSchema>;

/** Settings after defaults. Flags are applied on top by each command. */
export interface Settings {
  readonly deck: string;
  readonly output: string;
  readonly theme: string | undefined;
  /** The stage shape of `aspect` in the config, or undefined for the deck's own. */
  readonly aspect: 'fill' | '16:9' | '16:10' | '4:3' | undefined;
  /** `typeScale` in the config, or undefined for the deck's own. */
  readonly typeScale: number | undefined;
  readonly singleFile: boolean;
  readonly author: string | undefined;
  readonly keywords: readonly string[];
  readonly templatesDir: string;
  readonly watermark: boolean;
  readonly lint: boolean;
  /** `network.accept` of the environment and of the project config file, kept apart because only the first may name an origin. */
  readonly acceptEnv: readonly string[];
  readonly acceptProject: readonly string[];
  /** The project config file that was found, relative to the project root. */
  readonly acceptFile: string | undefined;
  /** The owner's trust level of the environment and of the project config file, kept apart because only the first may grant `custom`. */
  readonly trustEnv: 'strict' | 'extended' | 'custom' | undefined;
  readonly trustProject: 'strict' | 'extended' | 'custom' | undefined;
  readonly port: number;
  readonly lan: boolean;
  readonly withSteps: boolean;
  readonly notes: boolean;
  readonly outline: boolean;
}

export const configJsonSchema = (): Record<string, unknown> => ({
  ...z.toJSONSchema(ConfigSchema, { target: 'draft-7' }),
  title: 'pnyx.config.yaml',
});

export const DEFAULT_SETTINGS: Settings = {
  deck: APP_DEFAULTS.files.deck,
  output: APP_DEFAULTS.files.outputDir,
  theme: undefined,
  aspect: undefined,
  typeScale: undefined,
  singleFile: false,
  author: undefined,
  keywords: [],
  templatesDir: APP_DEFAULTS.files.templatesDir,
  watermark: true,
  lint: true,
  acceptEnv: [],
  acceptProject: [],
  acceptFile: undefined,
  trustEnv: undefined,
  trustProject: undefined,
  port: APP_DEFAULTS.server.port,
  lan: false,
  withSteps: false,
  notes: false,
  outline: false,
};
