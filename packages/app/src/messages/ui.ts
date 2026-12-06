// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fill } from './fill';
import type { Params } from './fill';

/** Lines of the service layer that end up in results: diff, dev, handout and script texts, and the agent handoff. */
const APP_UI = {
  devRebuilt: 'rebuilt in {ms} ms',
  devFailed: 'build failed',
  scriptSlide: 'Slide {n}: {title}',
  scriptNoNotes: 'No notes.',
  pdfNoteLabel: 'Speaker notes',
  handoutDate: '{date}',
  handoutPage: 'Page {n} of {total}',
  handoutNoNotes: 'No notes.',
  handoutNotesLine: 'Notes',
  diffAbsent: '(none)',
  diffSummary:
    '{added} added, {removed} removed, {moved} moved, {changed} changed, {meta} meta changes.',
  diffAdded: '+ slide {id} "{title}" at position {n}',
  diffRemoved: '- slide {id} "{title}" was at position {n}',
  diffMoved: '~ slide {id} moved from position {from} to {to}',
  diffChanged: '* slide {id} "{title}" changed: {fields}',
  diffField: '    {path}: {before} -> {after}',
  diffMeta: '* {path}: {before} -> {after}',
  diffBefore: 'before',
  diffAfter: 'after',
  devFinding: '{level}{where}{code}: {message}{fix}',
  devLevelError: 'error ',
  devWhere: 'slide {slide} ',
  devFix: ' | fix: {fix}',
  devClean: 'no findings',
  devFindingsCount: '{count} findings',
  devOpening: 'opening {url}',
  presentApp: 'Deck window: {browser} as an app window, without tabs or address bar.',
  presentFirefox:
    'Deck window: Firefox has no app window mode, so it opens a normal window{why}. Use --browser chrome, edge or brave for an app window.',
  presentKiosk:
    'Deck window: Firefox has no app window mode, so --fullscreen uses its kiosk mode{why}. Quit it with Ctrl+C here or with the browser quit key.',
  presentSafari:
    'Deck window: Safari has no app window mode, so it opens a normal window{why}. Use --browser chrome, edge or brave for an app window.',
  presentDefault:
    'Deck window: the default browser opens a normal window{why}. Use --browser chrome, edge or brave for an app window.',
  presentWhyApp: ' (Chrome, Edge and Brave were not found)',
  presentWhyNone: ' (no known browser was found)',
  presentSharedProfile:
    'The window joins a running browser if there is one, so size, position and fullscreen may be ignored.',
  presentMacStays:
    'On macOS a browser keeps running after its window is closed. Press Ctrl+C to stop, which also quits it.',
  presentNoClose: 'Closing the window does not stop pnyx. Press Ctrl+C to stop.',
  presentIgnored: '{flags} not supported by {browser}, ignored.',
  presentFullscreenKeys: 'Press Ctrl+Cmd+F in the window for fullscreen.',
  presentClosed: 'Deck window closed, stopping.',
  presentEarlyExit:
    '{browser} ended {ms} ms after the start (exit code {code}), so the window may live on in another process. Press Ctrl+C to stop.',
  presentByHand: 'Open the deck by hand: {url}',
  presentNoLauncher: 'no browser launcher on this system',
  presentNotLocal: 'not a local deck URL',
  handoffPrompt:
    'Read AGENTS.md and the brief in deck.md. Build the deck with the pnyx tools or CLI: ask me anything unclear first, outline, then generate, validate, render and show me the slides.',
  agentsLangNote:
    'Set `lang` in deck.md to the language the person writes in if the guess there is wrong.',
  agentsBriefNote: 'The request of the person is in deck.md under `brief.request`. Read it first.',
  agentsFirstHead: 'First message',
} as const;

export type AppUiKey = keyof typeof APP_UI;

export const appUi = (key: AppUiKey, params?: Params): string => fill(APP_UI[key], params);
