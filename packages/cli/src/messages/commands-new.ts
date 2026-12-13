// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CommandDef, OptionDef } from '../commands/types';

const FORCE: OptionDef = { name: 'force', type: 'boolean', summary: 'Replace existing files.' };

export const COMMAND_NEW: CommandDef = {
  name: 'new',
  summary: 'Create a deck folder, with a few questions in a terminal.',
  description:
    'In a terminal it asks three short questions: the title, what the talk is about (the request) and how it should look. Every question has a flag, and a run without a terminal, in CI or in an agent session never asks. It writes deck.md with your words under brief, pnyx.config.yaml, AGENTS.md, .gitignore and an assets folder, then prints a short prompt for any coding agent opened in that folder. In a terminal it also copies the prompt to the clipboard when a clipboard tool exists. Only --agent starts an agent for you. To connect your agents to pnyx, run pnyx init once.',
  args: [
    {
      name: 'name',
      summary: 'Folder to create the deck in. Default: made from the title, else my-talk.',
    },
  ],
  options: [
    {
      name: 'title',
      type: 'string',
      value: 'text',
      summary: 'Deck title. Left out, the agent can name the talk.',
    },
    {
      name: 'request',
      type: 'string',
      value: 'text|@file|-',
      summary:
        'What the talk is about, in your own words, stored as brief.request. @file reads a file of the project, - reads stdin.',
    },
    {
      name: 'look',
      type: 'string',
      value: 'theme|text',
      summary:
        'A built-in theme, a saved template or a few words about the look. Default: the agent decides.',
    },
    {
      name: 'agent',
      type: 'string',
      value: 'name',
      summary:
        'Start this agent in the new folder with the prompt: claude, codex, gemini, hermes or opencode. Default: no agent is started.',
    },
    {
      name: 'yes',
      short: 'y',
      type: 'boolean',
      summary: 'Accept every default and ask nothing.',
    },
    {
      name: 'no-launch',
      type: 'boolean',
      summary: 'With --agent: do not start the agent, only print the command.',
    },
    {
      name: 'template',
      type: 'string',
      value: 'name',
      summary:
        'Template to start from. Default: blank (a title and a closing slide). empty is one title slide and nothing else, talk is a short sample talk, world-journey is a flight through a 3D city with a script (trust custom).',
    },
    {
      name: 'theme',
      type: 'string',
      value: 'name',
      summary: 'Built-in theme for the deck, like --look <theme>.',
    },
    {
      name: 'eject',
      type: 'boolean',
      summary: 'Copy the theme to theme.pnyx so you can edit it.',
    },
    FORCE,
  ],
  examples: [
    'pnyx new',
    'pnyx new my-talk --yes --title "My talk"',
    'pnyx new --title "Q3 review" --request @brief.md --look warm-editorial --agent claude',
  ],
  json: '{ dir, template, files: [{ path, bytes }], title, lang, look, agent, handoff }',
};
