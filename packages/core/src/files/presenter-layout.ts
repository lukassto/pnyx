// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';

/** Panels of the speaker page that a presenter layout places. */
const PRESENTER_PANELS = ['current', 'next', 'notes', 'slides', 'tools', 'timer'] as const;
/** A layout needs one of these, or the speaker page would show neither slide nor notes. */
const MAIN_PANELS = ['current', 'next', 'notes'];
/** The deepest level a split may sit on: the root is level 0, as the speaker page counts. */
const MAX_DEPTH = 4;
const MAX_PARTS = 4;
const SUM_SLACK = 1;
const MAX_NAME = 40;
const MAX_TAGS = 8;
const MAX_TAG = 24;
const MAX_ID = 64;

const Area = z.strictObject({
  area: z.array(z.enum(PRESENTER_PANELS)).min(1).max(PRESENTER_PANELS.length),
  tabs: z.literal(true).optional(),
});

type Node =
  z.infer<typeof Area> | { dir: 'row' | 'column'; parts: { ratio: number; node: Node }[] };

/** A split whose ratios add up to 100, holding nodes of the next level. */
const split = (inner: z.ZodType<Node>) =>
  z
    .strictObject({
      dir: z.enum(['row', 'column']),
      parts: z
        .array(z.strictObject({ ratio: z.number().gt(0).lt(100), node: inner }))
        .min(2)
        .max(MAX_PARTS),
    })
    .refine((s) => Math.abs(s.parts.reduce((a, p) => a + p.ratio, 0) - 100) <= SUM_SLACK, {
      error: 'the ratios of a split add up to 100',
    });

/** A node of `level`. The depth is bounded, so the schema is spelled out level by level, never recursive. */
function nodeAt(level: number): z.ZodType<Node> {
  if (level >= MAX_DEPTH) return Area;
  return z.union([Area, split(nodeAt(level + 1))]);
}

const panelsOf = (n: Node): string[] =>
  'area' in n ? [...n.area] : n.parts.flatMap((p) => panelsOf(p.node));

/** The arrangement: version 1 of the tree the speaker page draws. */
const Tree = z
  .strictObject({ v: z.literal(1), root: nodeAt(0) })
  .refine((t) => new Set(panelsOf(t.root)).size === panelsOf(t.root).length, {
    error: 'a panel is placed once',
  })
  .refine((t) => panelsOf(t.root).some((p) => MAIN_PANELS.includes(p)), {
    error: 'the current slide, the next slide or the notes are placed',
  });

/**
 * A presenter layout as a file: one arrangement of the speaker page. The speaker page writes it
 * through `pnyx dev`, below the per-user config folder or in the deck project.
 */
export const PresenterLayoutPayload = z.strictObject({
  name: z.string().trim().min(1).max(MAX_NAME),
  /** Stable id, so pins and the recent list survive a rename. */
  id: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .max(MAX_ID)
    .optional(),
  tree: Tree,
  dock: z.enum(['bottom', 'top', 'left', 'right']).optional(),
  tags: z.array(z.string().min(1).max(MAX_TAG)).max(MAX_TAGS).optional(),
  /** When the layout was last saved, in milliseconds since the epoch. */
  modified: z.number().int().min(0).optional(),
});
