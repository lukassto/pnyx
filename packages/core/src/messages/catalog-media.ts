// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { MediaCode } from './codes';

/** Messages for the video and demo slides, local video files and the network opt-in. */
export const MEDIA_MESSAGES: Record<MediaCode, MessageEntry> = {
  E_SCHEMA_VIDEO_SOURCE: {
    message: 'A video slide needs exactly one source, found {count}.',
    fix: 'Set one of "src", "youtube" or "vimeo".',
  },
  E_SCHEMA_VIDEO_FORMAT: {
    message: 'The video file "{src}" is not an mp4 or webm file.',
    fix: 'Use a file that ends in .mp4 or .webm.',
  },
  E_SCHEMA_VIDEO_ID: {
    message: 'The value in "{field}" is not a {provider} video id.',
    fix: 'Use the video id: {rule}.',
  },
  E_SCHEMA_VIDEO_AUTOPLAY: {
    message: 'Autoplay is not available for a {provider} video, the click starts it.',
    fix: 'Remove "autoplay".',
  },
  E_SCHEMA_VIDEO_RANGE: {
    message: 'The end of the video ({end} s) is not after its start ({start} s).',
    fix: 'Make "end" larger than "start" or remove it.',
  },
  E_SCHEMA_DEMO_TARGET: {
    message: 'A demo slide needs a "url" or an "app".',
    fix: 'Set "url" to the page to open or "app" to the program to switch to.',
  },
  E_SCHEMA_DEMO_URL: {
    message: 'The address in "{field}" is not allowed. Only https, and http on this computer, are.',
    fix: 'Use an https:// address without a user name, or http:// with localhost, 127.0.0.1 or [::1].',
  },
  E_SCHEMA_DEMO_EMBED_URL: {
    message: 'The mode "embed" shows a page, so it needs a "url".',
    fix: 'Set "url" or use the mode "window".',
  },
  E_SCHEMA_DEMO_QR: {
    message:
      'A QR code needs a public https address, a local address means nothing to the audience.',
    fix: 'Use an https:// "url" or set "qr" to false.',
  },
  E_LINT_VIDEO_NO_POSTER: {
    message:
      'The video on slide {slide} has no poster, so the slide shows a blank frame before play.',
    fix: 'Add "poster" with an image from the deck folder.',
  },
  E_LINT_VIDEO_AUTOPLAY_SOUND: {
    message: 'The video on slide {slide} autoplays with sound, a browser may block that.',
    fix: 'Set "muted: true" or remove "autoplay".',
  },
  E_LINT_VIDEO_LONG: {
    message: 'The video on slide {slide} runs {minutes} minutes.',
    fix: 'Set "end" to show only the part you need.',
  },
  E_LINT_DEMO_FRAMING_UNKNOWN: {
    message:
      'Most sites refuse to be shown inside a page, and pnyx cannot check that for {host}. The mode "embed" is meant for your own app on localhost.',
    fix: 'Use the mode "window" for a site you do not run. The overlay keeps an Open in window link either way.',
  },
  E_RENDER_VIDEO_MISSING: {
    message: 'The video "{src}" was not provided.',
    fix: 'Put the file in the deck folder at that path.',
  },
  E_RENDER_VIDEO_INVALID: {
    message: 'The video "{src}" is not a supported video: {detail}',
    fix: 'Use an mp4 or webm file.',
  },
  E_RENDER_VIDEO_TOO_LARGE: {
    message: 'The video "{src}" is {size} MB, more than the {max} MB that {output} takes.',
    fix: 'Use a smaller video, or build a folder instead of a single file.',
  },
  E_RENDER_VIDEO_UNUSED: {
    message: 'The video "{src}" is not used by any slide.',
    fix: 'Remove the file or reference it from a video slide.',
  },
  E_TRUST_NET_NOT_ACCEPTED: {
    message: 'Slide {slide} wants to load {host}. It is shown as a link.',
    fix: 'Run with --accept-network {preset}, or set it once in pnyx.config.yaml (presets only), after you decided that the deck may contact that host.',
  },
  E_TRUST_NET_ACCEPTED: {
    message:
      'This deck can load content from {hosts}. These sites can see your IP address and that you opened the deck.',
    fix: 'No action needed. Online players need the deck served over http (dev, present or serve), a file opened from disk shows links. Offline, build without --accept-network so these slides become link cards.',
  },
  E_TRUST_NET_UNUSED: {
    message: 'The accepted host {host} is not used by any slide.',
    fix: 'Remove it from --accept-network or network.accept.',
  },
  E_TRUST_NET_CUSTOM_REFUSED: {
    message:
      'This deck has the trust level "custom", so the accepted hosts {hosts} are ignored and its video and demo slides are links.',
    fix: 'A deck that runs its own scripts never gets frames. Use the level "strict" or "extended" for slides that load a player.',
  },
  E_TRUST_NET_CONFIG_IGNORED: {
    message:
      'The entry "{host}" in {file} was ignored. A project file can accept the presets youtube and vimeo only.',
    fix: 'Pass it as --accept-network {host}, or set PNYX_ACCEPT_NETWORK.',
  },
  E_TRUST_NET_HOST_INVALID: {
    message: 'The accepted host "{host}" is not allowed.',
    fix: 'Use youtube, vimeo or one exact origin such as https://demo.example.com. Plain http is for localhost, 127.0.0.1 and [::1] only. No wildcards, paths or user names.',
  },
};
