// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import type { CommandDef, OptionDef } from '../commands/types';

const HOST = APP_DEFAULTS.server.host;

const THEME: OptionDef = {
  name: 'theme',
  type: 'string',
  value: 'name|file',
  summary: 'Built-in theme name or theme file path. Overrides the deck.',
  env: 'PNYX_THEME',
};
const OUT: OptionDef = {
  name: 'output',
  short: 'o',
  type: 'string',
  value: 'dir',
  summary: 'Folder for the build output. Default dist.',
  env: 'PNYX_OUTPUT',
};
const DECK = {
  name: 'deck',
  summary: 'A deck.md file or a folder with deck.md. Default deck.md.',
} as const;
const PORT: OptionDef = {
  name: 'port',
  type: 'string',
  value: 'number',
  summary: `Port to listen on. Default ${APP_DEFAULTS.server.port}.`,
  env: 'PNYX_PORT',
};

export const COMMANDS_A: readonly CommandDef[] = [
  {
    name: 'validate',
    summary: 'Check a deck against the schema and the semantic rules.',
    description:
      'Reads the deck and writes nothing. Reports every problem with slide, field path, code and fix. Unknown fields are errors. A deck with schema errors is still checked for missing images, and each missing image is reported once for every slide that uses it.',
    args: [DECK],
    options: [{ name: 'strict', type: 'boolean', summary: 'Treat warnings as errors.' }],
    examples: ['pnyx validate --json'],
    json: '{ file, title, lang, theme, slides: [{ index, id, type, title }], warnings }',
  },
  {
    name: 'build',
    summary: 'Build the deck and the speaker page.',
    description:
      'Writes index.html, notes.html and the assets, copies the images the deck uses and runs the lint gate.',
    args: [DECK],
    options: [
      OUT,
      {
        name: 'single-file',
        type: 'boolean',
        summary: 'One self-contained page per file.',
        env: 'PNYX_SINGLE_FILE',
      },
      THEME,
      {
        name: 'no-lint',
        type: 'boolean',
        summary:
          'Skip the lint gate: the browser lint and the check for sample text. Env: PNYX_LINT=false. Config: lint.',
      },
    ],
    examples: ['pnyx build deck.md -o dist', 'pnyx build --single-file'],
    json: '{ output, files: [{ path, bytes }], lint, slideCount, network: { accepted, unused, blocked } }',
  },
  {
    name: 'dev',
    summary: 'Build, serve and rebuild on every change.',
    description: `Serves on ${HOST} (--port, default ${APP_DEFAULTS.server.port} or serve.port of the config, is an error when it is taken) and reloads the page after each successful rebuild. After each build it prints one line per lint finding with the slide id and the fix. A failed rebuild shows a toast and keeps the last build.`,
    args: [DECK],
    options: [
      PORT,
      {
        name: 'host',
        type: 'string',
        value: 'name',
        summary: `Host name in the printed URLs: ${HOST} (default) or ${APP_DEFAULTS.server.hostName}. The server always listens on the loopback address only.`,
      },
      {
        name: 'open',
        type: 'boolean',
        summary: 'Open the speaker page in the default browser once the server runs.',
      },
      {
        name: 'no-lint',
        type: 'boolean',
        summary:
          'Skip the browser lint on each rebuild. The deck checks still run. Env: PNYX_LINT=false. Config: lint.',
      },
      OUT,
      THEME,
    ],
    examples: ['pnyx dev --open', 'pnyx dev --port 4200 --host localhost'],
    json: '{ deckUrl, presenterUrl, port }',
  },
  {
    name: 'present',
    summary: 'Build, serve and show the deck in a window of its own.',
    description: `Like dev, and then opens the deck in an app window: only the slides, with the native window frame and no tabs or address bar. Chrome, Edge and Brave give that window. Firefox and Safari have no app mode and open a normal window, and pnyx says so in one line. The speaker page opens in the default browser unless --no-speaker. With the default own profile, closing the deck window stops the command on Windows and Linux. On macOS a browser keeps running after its last window closes, so Ctrl+C stops it there. Ctrl+C always closes the window it opened.`,
    args: [DECK],
    options: [
      PORT,
      {
        name: 'browser',
        type: 'string',
        value: 'name',
        summary:
          'auto (default: Chrome, Edge, Brave, Firefox, Safari, then the system default), chrome, edge, brave, firefox, safari or default.',
      },
      {
        name: 'browser-path',
        type: 'string',
        value: 'file',
        summary:
          'Full path of a browser program, for a browser pnyx does not find. Needs --browser chrome, edge, brave or firefox.',
      },
      {
        name: 'profile',
        type: 'string',
        value: 'mode',
        summary:
          'temp (default): a throw-away browser profile, so the window flags always apply and closing the window ends the command. none: join the running browser, where size and position may be ignored.',
      },
      {
        name: 'fullscreen',
        type: 'boolean',
        summary: 'Open the deck window fullscreen. Firefox uses its kiosk mode.',
      },
      {
        name: 'position',
        type: 'string',
        value: 'x,y',
        summary:
          'Screen position of the window in pixels, for example 1920,0 for a second screen to the right. Chrome, Edge and Brave only.',
      },
      {
        name: 'size',
        type: 'string',
        value: 'w,h',
        summary: `Window size in pixels. Default ${APP_DEFAULTS.present.window.width},${APP_DEFAULTS.present.window.height}. Chrome, Edge and Brave only.`,
      },
      {
        name: 'layout',
        type: 'string',
        value: 'name',
        summary:
          'Arrangement of the speaker page for this run: notes-first, mark, balanced, stage, notes, preview, next or notes-only. It goes into the speaker page address as ?layout= and is not stored.',
      },
      {
        name: 'no-speaker',
        type: 'boolean',
        summary: 'Do not open the speaker page. Its URL is still printed.',
      },
      {
        name: 'no-lint',
        type: 'boolean',
        summary:
          'Skip the browser lint on each rebuild. The deck checks still run. Env: PNYX_LINT=false. Config: lint.',
      },
      OUT,
      THEME,
    ],
    examples: [
      'pnyx present',
      'pnyx present --layout notes',
      'pnyx present --fullscreen --position 1920,0',
      'pnyx present --browser firefox --no-speaker',
    ],
    json: '{ deckUrl, presenterUrl, port }',
  },
  {
    name: 'serve',
    summary: 'Serve a built deck with presenter sync.',
    description: `Binds to ${HOST}. With --lan it listens on the network and prints a QR code for a phone clicker. The token is part of the URL fragment.`,
    args: [{ name: 'dir', summary: 'Built folder. Default dist.' }],
    options: [
      PORT,
      {
        name: 'lan',
        type: 'boolean',
        summary: 'Listen on the network. Anyone on it can load the deck.',
        env: 'PNYX_LAN',
      },
    ],
    examples: ['pnyx serve dist --lan'],
    json: '{ deckUrl, presenterUrl, clickerUrl, port, lan }',
  },
  {
    name: 'lint',
    summary: 'Check the deck and the rendered page.',
    description:
      'Runs the deck checks and, when `@pnyx/lint` and Playwright are installed, the browser lint. The page is rendered in memory: lint writes no file, neither the deck nor a build.',
    args: [DECK],
    options: [THEME],
    examples: ['pnyx lint --json'],
    json: '{ problems, browserLint }',
  },
  {
    name: 'render',
    summary: 'Render a PNG per slide and an optional contact sheet.',
    args: [DECK],
    options: [
      { name: 'slide', type: 'string', value: 'id', summary: 'Render one slide by id.' },
      {
        name: 'slides',
        type: 'string',
        value: 'range',
        summary: 'Render these slide numbers, such as 3, 2-5 or 1,3-5.',
      },
      {
        name: 'size',
        type: 'string',
        value: 'WxH',
        summary: 'Browser window of each image, such as 1280x720. Default the stage size.',
      },
      {
        name: 'width',
        type: 'string',
        value: 'px',
        summary: 'Window width alone; the height follows the deck aspect ratio.',
      },
      {
        name: 'height',
        type: 'string',
        value: 'px',
        summary: 'Window height alone; the width follows the deck aspect ratio.',
      },
      { name: 'contact-sheet', type: 'boolean', summary: 'Also write contact-sheet.png.' },
      {
        name: 'step',
        type: 'string',
        value: 'n|last',
        summary:
          'Show this build step on every slide, or the last one. Default: step 0, before any build step.',
      },
      {
        name: 'output',
        short: 'o',
        type: 'string',
        value: 'dir',
        summary: 'Folder for the images, inside the project folder. Default shots.',
      },
      THEME,
    ],
    examples: ['pnyx render --contact-sheet', 'pnyx render --slides 1,3-5 --size 1280x720'],
    json: '{ files: [{ path, bytes }], contactSheet }',
  },
];
