// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef } from '../commands/types';

/** The commands that help to build free decks: copyable recipes and the scene geometry check. */
export const COMMANDS_SCENE: readonly CommandDef[] = [
  {
    name: 'recipes',
    summary: 'List small ready slides or print one to copy into deck.md.',
    description:
      'Without a name it lists the recipes: a cycle, a branch with packets, a layered flow, a pipeline, a compare slider, a checklist, a typing terminal, counters and a glow background. With a name it prints the slide block, ready to paste and adapt. Every recipe builds without a geometry warning.',
    args: [{ name: 'name', summary: 'The recipe to print.' }],
    options: [],
    examples: ['pnyx recipes', 'pnyx recipes branch >> deck.md'],
    json: '{ recipes: [{ name, type, summary, source }] }',
  },
  {
    name: 'scene check',
    summary: 'Check the geometry of the scenes of a deck, without a browser.',
    description:
      'Reads the deck with the schema, then lays out every scene and reports nodes outside the canvas, nodes on top of each other, edges that pass through a node, labels wider than their node and too much motion at once. The findings are warnings and the exit code is 0, so it fits into a quick loop: change the scene, check, render.',
    args: [{ name: 'deck', summary: 'A deck.md file or a folder with deck.md. Default deck.md.' }],
    options: [{ name: 'slide', type: 'string', value: 'id', summary: 'Check one slide by id.' }],
    examples: ['pnyx scene check --json', 'pnyx scene check --slide one-round'],
    json: '{ scenes: [{ id, slide, findings }] }',
  },
];
