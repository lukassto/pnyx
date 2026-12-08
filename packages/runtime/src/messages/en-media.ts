// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Strings of video and demo slides on the deck page and the speaker page. */
export const enMedia = {
  'key.demo': 'Open or close the demo of this slide',
  'key.media': 'Play or pause the video of this slide',
  'media.back': 'Back to the slides',
  'media.demoOpen': 'Demo open',
  'media.demoOpenHint': 'The audience sees the demo. Press U to close it.',
  'toast.demoOpened': 'Demo open. U or Esc goes back to the slide.',
  'toast.demoClosed': 'Back at the slide',
  'toast.demoNone': 'This slide has no demo.',
  'toast.demoWindow':
    'Demo opened in a new window. If nothing opened, allow pop-ups for this page.',
  'toast.demoDeckPage': 'Press U on the deck page: this slide opens its demo in a window.',
  'toast.mediaNone': 'This slide has no video.',
  'toast.mediaControls': 'Use the controls of the player.',
  'toast.mediaBlocked': 'The browser blocked autoplay. Press K to play.',
  'toast.mediaFile':
    'Players of other sites need the deck served over http. Use the link, or present with pnyx present or pnyx dev.',
  'toast.mediaRefused': 'This video address is not allowed on this page.',
} as const;
