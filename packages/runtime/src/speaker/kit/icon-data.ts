// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * Icons of the speaker page on a 24 grid, one string per icon. Parts are split by `|`: a path
 * starts with `M`, `c x y r` is a circle, `r x y w h rx` a rectangle and a trailing ` f` fills
 * it. `w2.6:` in front of a path sets a heavier stroke for dot glyphs.
 */
export const ICONS = {
  pointer: 'M5 3l14 7-6 2-2 6z',
  laser:
    'c 12 12 2.5|M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M5.6 18.4l2-2M16.4 7.6l2-2',
  pen: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  hl: 'M9 14l6-6 3 3-6 6H9zM9 17l-3 3h5M15 8l1-1',
  eraser: 'M5 15l8-9 6 6-6 8H8zM9 11l6 6M12 20h8',
  pin: 'M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z|c 12 11 2',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  chev: 'M6 9l6 6 6-6',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  layout: 'M3 5h18v14H3zM9 5v14M9 12h12',
  search: 'c 11 11 6.5|M20 20l-4.2-4.2',
  play: 'M7 4l12 8-12 8z',
  pause: 'M8 5v14M16 5v14',
  reset: 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5',
  clock: 'c 12 12 9|M12 7v5l3 2',
  check: 'M5 12l5 5 9-10',
  x: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  grip: 'w2.6:M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z|c 12 12 3',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  down: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  up: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  folder: 'M3 7h7l2 2h9v10H3z',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  kbd: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  drop: 'M14 6l4 4M16 4l4 4-9 9H7v-4zM5 21l2-2',
  info: 'c 12 12 9|M12 11v5M12 8h.01',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  cmd: 'M9 9V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z',
  notes: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h5',
  slides: 'M3 5h18v10H3zM8 19h8',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  palette:
    'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2.5 1.5-2.5H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z|M7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
  timer: 'c 12 13 8|M12 9v4M9 2h6',
  bar: 'M3 5h18v5H3zM7 7.5h.01M11 7.5h4M3 16h6M13 16h8M3 20h12',
  sync: 'M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4',
  target: 'c 12 12 9|c 12 12 4',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  ask: 'c 12 12 9|M9.6 9.6a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1.1.8-1.1 1.6M12 17h.01',
  demo: 'M3 5h18v12H3zM10 9l5 3-5 3zM8 21h8',
  more: 'w2.6:M5 12h.01M12 12h.01M19 12h.01',
  person: 'c 12 8 4|M4 21c1-4.5 4-6 8-6s7 1.5 8 6',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z',
  warn: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  rail: 'M3 5h18v14H3zM8 5v14M14 10l-2 2 2 2',
  blank: 'r 4 5 16 14 2 f',
  blankw: 'r 4 5 16 14 2',
  scrblack: 'r 3 5 18 12 2 f|M9 20h6',
  scrwhite: 'r 3 5 18 12 2|M9 20h6',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  sliders: 'M5 4v16M12 4v16M19 4v16M3 9h4M10 15h4M17 8h4',
} as const;

/** Name of a speaker page icon. */
export type IconName = keyof typeof ICONS;

/** The pnyx mark, a filled shape on its own view box. */
export const MARK = {
  viewBox: '14 8 68 84',
  d: 'M14 8H56A26 26 0 1 1 56 60H54V82H64V92H14V82H24V16H14ZM35 16H43V82H35ZM54 18H56A16 16 0 1 1 56 50H54Z',
} as const;
