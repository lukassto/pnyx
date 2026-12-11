// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * The values of every setting the speaker page exports, by id. A test compares this list with
 * docs/reference/presenter-settings.md, which is generated from the tables of the speaker page, so
 * the file schema accepts exactly the ids and values the page writes. `markColor` also takes a
 * typed colour, see `SettingsPayload`.
 */
export const SETTING_VALUES: Readonly<Record<string, readonly [string, ...string[]]>> = {
  markColor: ['magenta', 'red', 'orange', 'green', 'blue', 'white'],
  boxWidth: ['thin', 'normal', 'bold'],
  pinSize: ['small', 'medium', 'large'],
  markNumbers: ['on', 'off'],
  boxFill: ['none', 'light', 'medium'],
  markFade: ['off', '5', '10', '30'],
  markClear: ['off', 'on'],
  pointerStyle: ['arrow', 'dot', 'ring', 'cross'],
  pointerTone: ['black', 'white', 'magenta', 'accent'],
  pointerSize: ['small', 'medium', 'large', 'xl'],
  pointerFade: ['1', '2', '5', 'never'],
  pointerTrail: ['off', 'on'],
  laserColor: ['accent', 'accent-alt', 'good', 'bad', 'ink', 'yellow', 'blue', 'magenta'],
  laserSize: ['small', 'medium', 'large', 'xl'],
  laserTrail: ['none', 'short', 'long'],
  laserFade: ['1', '2', '4', 'never'],
  penColor1: ['accent', 'accent-alt', 'good', 'bad', 'ink', 'yellow', 'blue', 'magenta'],
  penWidth: ['thin', 'normal', 'thick'],
  hlWidth: ['thin', 'normal', 'thick'],
  penColor2: ['accent', 'accent-alt', 'good', 'bad', 'ink', 'yellow', 'blue', 'magenta'],
  penColor3: ['accent', 'accent-alt', 'good', 'bad', 'ink', 'yellow', 'blue', 'magenta'],
  penColor4: ['accent', 'accent-alt', 'good', 'bad', 'ink', 'yellow', 'blue', 'magenta'],
  hlOpacity: ['light', 'medium', 'strong'],
  progressBar: ['on', 'off'],
  slideCounter: ['on', 'off'],
  smoothing: ['off', 'normal', 'strong'],
  keepDrawings: ['on', 'off'],
  layout: ['balanced', 'stage', 'notes', 'preview', 'next', 'notes-only', 'custom'],
  previewSide: ['left', 'right'],
  splitX: ['30', '35', '40', '45', '50', '55', '60', '65', '70', '75'],
  nextPreview: ['on', 'off'],
  splitY: ['20', '25', '30', '35', '40', '45', '50', '55', '60'],
  showCurrent: ['on', 'off'],
  showNotes: ['on', 'off'],
  showTimer: ['on', 'off'],
  showSlides: ['on', 'off'],
  density: ['comfortable', 'compact'],
  startView: ['auto', 'deck', 'presenter', 'split'],
  cursorHide: ['1', '2', '5', 'never'],
  chromeHide: ['corner', '2', '3', '5', 'never'],
  notesScroll: ['page', 'shift'],
  keyAccel: ['on', 'off'],
  touchNav: ['on', 'off'],
  blackout: ['black', 'white'],
  rememberSlide: ['on', 'off'],
  clickAdvance: ['off', 'deck', 'both'],
};
