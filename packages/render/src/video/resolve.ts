// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, isLocalRef, warningIssue } from '@pnyx/core';
import type { Deck, Issue } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { toBase64 } from '../theme/fonts';
import type { AssetMap } from '../types';

const V = RENDER_DEFAULTS.video;
const MB = 1024 * 1024;

/** A video file ready for a `<video>` element. */
export interface VideoFile {
  readonly url: string;
  readonly mime: string;
}

/** The prepared video files of a render. */
export interface VideoSet {
  readonly resolve: (src: string) => VideoFile | undefined;
  readonly used: ReadonlySet<string>;
  readonly issues: readonly Issue[];
}

/** The media type the first bytes show, or undefined for anything but mp4 and webm. */
function sniffVideo(bytes: Uint8Array): string | undefined {
  const tag = String.fromCharCode(...bytes.subarray(4, 8));
  // An ISO base media file can also be audio, a picture or something else, so the brand has to be a video one.
  const brand = String.fromCharCode(...bytes.subarray(8, 12));
  if (tag === 'ftyp')
    return (V.videoBrands as readonly string[]).includes(brand) ? V.mimeTypes[0] : undefined;
  const ebml = [0x1a, 0x45, 0xdf, 0xa3].every((value, index) => bytes[index] === value);
  return ebml ? V.mimeTypes[1] : undefined;
}

function check(
  src: string,
  bytes: Uint8Array | undefined,
  single: boolean,
  where: { slide?: number; path: string },
): { file?: VideoFile; issue?: Issue } {
  if (bytes === undefined || !isLocalRef(src))
    return { issue: errorIssue('E_RENDER_VIDEO_MISSING', { src }, where) };
  const mime = sniffVideo(bytes);
  if (mime === undefined)
    return {
      issue: errorIssue(
        'E_RENDER_VIDEO_INVALID',
        { src, detail: 'not an mp4 or webm file' },
        where,
      ),
    };
  const limit = single ? V.singleFileMaxBytes : V.folderWarnBytes;
  const size = Math.ceil(bytes.length / MB);
  if (bytes.length > limit) {
    const params = {
      src,
      size,
      max: limit / MB,
      output: single ? 'a single-file page' : 'a folder',
    };
    return {
      ...(single
        ? { issue: errorIssue('E_RENDER_VIDEO_TOO_LARGE', params, where) }
        : { issue: warningIssue('E_RENDER_VIDEO_TOO_LARGE', params, where) }),
      ...(single ? {} : { file: { url: encodeURI(src), mime } }),
    };
  }
  return {
    file: { url: single ? `data:${mime};base64,${toBase64(bytes)}` : encodeURI(src), mime },
  };
}

/**
 * Checks every video file of the slides and prepares its URL: a data URI in single-file output,
 * the deck-relative path otherwise. The type comes from the first bytes, never from the name.
 */
export function prepareVideos(deck: Deck, assets: AssetMap, single: boolean): VideoSet {
  const files = new Map<string, VideoFile>();
  const issues: Issue[] = [];
  const done = new Set<string>();
  deck.slides.forEach((slide, index) => {
    if (slide.type !== 'video' || slide.src === undefined || done.has(slide.src)) return;
    done.add(slide.src);
    const found = check(slide.src, assets[slide.src], single, { slide: index + 1, path: 'src' });
    if (found.issue !== undefined) issues.push(found.issue);
    if (found.file !== undefined) files.set(slide.src, found.file);
  });
  return { resolve: (src) => files.get(src), used: done, issues };
}
