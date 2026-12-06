// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { z } from 'zod';
import type { Problem } from '../errors';
import type { DeckServices, ServerOptions } from '../ports';

export interface ToolContext {
  readonly services: DeckServices;
  readonly options: ServerOptions;
}

interface ToolAnnotations {
  readonly readOnlyHint: boolean;
  readonly destructiveHint: boolean;
  readonly idempotentHint: boolean;
  readonly openWorldHint: false;
}

export interface Image {
  readonly label: string;
  readonly base64: string;
}

/** What a tool run produces: data for `structuredContent`, a summary line and optional images. */
export type Outcome<O> =
  | {
      readonly ok: true;
      readonly data: O;
      readonly summary: string;
      readonly images?: readonly Image[];
    }
  | { readonly ok: false; readonly problems: readonly Problem[] };

export interface ToolDef<I extends z.ZodObject, O extends z.ZodObject> {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly inputSchema: I;
  readonly outputSchema: O;
  readonly annotations: ToolAnnotations;
  run(ctx: ToolContext, input: z.output<I>): Promise<Outcome<z.output<O>>>;
}

/** A tool with its types erased, so a list of tools can be stored and registered. */
export interface AnyTool {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly inputSchema: z.ZodObject;
  readonly outputSchema: z.ZodObject;
  readonly annotations: ToolAnnotations;
  run(ctx: ToolContext, input: unknown): Promise<Outcome<object>>;
}

export function defineTool<I extends z.ZodObject, O extends z.ZodObject>(
  def: ToolDef<I, O>,
): AnyTool {
  return { ...def, run: (ctx, input) => def.run(ctx, input as z.output<I>) };
}

export const done = <O>(data: O, summary: string, images?: readonly Image[]): Outcome<O> => ({
  ok: true,
  data,
  summary,
  ...(images === undefined ? {} : { images }),
});

export const failed = (problems: readonly Problem[]): Outcome<never> => ({ ok: false, problems });
