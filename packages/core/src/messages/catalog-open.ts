// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { OpenCode } from './codes';

/** Messages of free mode and the `scene` slide type. Texts use `{name}` placeholders. */
export const OPEN_MESSAGES: Record<OpenCode, MessageEntry> = {
  E_TRUST_FREE_MODE: {
    message:
      'Free mode: this deck builds at the trust level "{level}", set by {source}. Fit, density and word limits are warnings.',
    fix: 'No action needed. Remove the setting to build at the level the deck declares.',
  },
  E_TRUST_CAPPED: {
    message:
      'The deck asks for the trust level "{asked}", the owner allows up to "{ceiling}" ({source}). It builds at "{ceiling}".',
    fix: 'Ask the person who owns the machine to raise the setting, or lower "trust" in the frontmatter.',
  },
  E_TRUST_CONFIG_IGNORED: {
    message:
      'The trust level "{level}" in {file} was ignored. A project file can set strict or extended only.',
    fix: 'Pass it as --trust {level}, or set PNYX_TRUST.',
  },
  E_SCHEMA_SCENE_REF: {
    message: 'The {kind} "{id}" does not exist in this scene.',
    fix: 'Use the id of a {kind} that the scene defines: {known}.',
  },
  E_SCHEMA_SCENE_DUPLICATE_ID: {
    message: 'The id "{id}" is used twice in this scene.',
    fix: 'Give every node, edge, group and packet its own id.',
  },
  E_SCHEMA_SCENE_ROUTE: {
    message: 'The packet path goes from "{from}" to "{to}", but no edge connects them.',
    fix: 'Add an edge between the two nodes, or change the path.',
  },
  E_SCHEMA_SCENE_LAYOUT: {
    message: 'The node "{id}" {detail}.',
    fix: 'Add lanes to the scene, or use another layout.',
  },
  E_SCHEMA_SCENE_DRIVE: {
    message: 'The scene sets {detail}.',
    fix: 'A scene moves by its own steps: leave out build: items.',
  },
  E_SCHEMA_SCENE_STEP: {
    message: 'Step {step} {detail}.',
    fix: 'Set slider in a step only when the scene has a node with shape: slider.',
  },
  E_LINT_SCENE_OUTSIDE_CANVAS: {
    message: 'The {kind} "{id}" reaches outside the canvas of {w} by {h}.',
    fix: 'Move it with "at" or make the canvas larger.',
  },
  E_LINT_SCENE_NODE_OVERLAP: {
    message: 'The nodes "{a}" and "{b}" overlap.',
    fix: 'Move one of them, or make them smaller with "size".',
  },
  E_LINT_SCENE_EDGE_CROSSES: {
    message: 'The edge from "{from}" to "{to}" passes through the node "{id}".',
    fix: 'Use route: orthogonal, curve or arc-over, or add a "via" point around the node.',
  },
  E_LINT_SCENE_LABEL_FIT: {
    message: 'The label of "{id}" is about {need} units wide, its node is {width}.',
    fix: 'Shorten the label or give the node a larger "size".',
  },
  E_LINT_SCENE_MOTION_DENSITY: {
    message: 'The scene moves {count} things at once.',
    fix: 'Fewer moving things are easier to follow: drop a packet, a trail or an idle effect.',
  },
};
