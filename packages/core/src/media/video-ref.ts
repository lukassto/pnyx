// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_NETWORK } from '../config/generated';

/** The two video sites a slide can name. */
export type VideoProvider = 'youtube' | 'vimeo';

/** A video on one of the sites: the id, and the hash of an unlisted Vimeo video. */
export interface VideoRef {
  readonly provider: VideoProvider;
  readonly id: string;
  readonly hash?: string;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^[0-9]{1,12}$/;
const VIMEO_HASH = /^[0-9a-f]{1,16}$/;

/** What the author may write for each site, for the fix hint. */
export const VIDEO_ID_RULE: Readonly<Record<VideoProvider, string>> = {
  youtube: '11 letters, digits, "-" or "_"',
  vimeo: 'digits only, quoted in YAML',
};

/** True for an id that is safe to put in a path: nothing but the characters of the site's ids. */
const isVideoId = (provider: VideoProvider, value: string): boolean =>
  (provider === 'youtube' ? YOUTUBE_ID : VIMEO_ID).test(value);

/** True for the hash of an unlisted Vimeo video. */
export const isVimeoHash = (value: string): boolean => VIMEO_HASH.test(value);

const hostOf = (origin: string): string => new URL(origin).hostname;
const YOUTUBE_BARE = hostOf(ENV_NETWORK.youtubeSite).replace(/^www\./, '');
const YOUTUBE_HOSTS = [hostOf(ENV_NETWORK.youtubeSite), YOUTUBE_BARE, `m.${YOUTUBE_BARE}`];

function fromYoutubeLink(url: URL): string | undefined {
  if (url.hostname === hostOf(ENV_NETWORK.youtubeShort)) return url.pathname.slice(1);
  if (!YOUTUBE_HOSTS.includes(url.hostname)) return undefined;
  const embed = /^\/embed\/([^/]+)$/.exec(url.pathname);
  if (embed !== null) return embed[1];
  return url.pathname === '/watch' ? (url.searchParams.get('v') ?? undefined) : undefined;
}

function fromVimeoLink(url: URL): { id: string; hash?: string } | undefined {
  const page = hostOf(ENV_NETWORK.vimeoSite);
  const path = url.hostname === page ? /^\/([0-9]+)(?:\/([0-9a-f]+))?$/.exec(url.pathname) : null;
  const player =
    url.hostname === hostOf(ENV_NETWORK.vimeoEmbed)
      ? /^\/video\/([0-9]+)$/.exec(url.pathname)
      : null;
  const found = path ?? player;
  const id = found?.[1];
  if (id === undefined) return undefined;
  const hash = found?.[2] ?? url.searchParams.get('h') ?? undefined;
  return hash === undefined ? { id } : { id, hash };
}

/** The https link a person pasted, as a URL, or undefined for anything else (userinfo included). */
function pastedLink(value: string): URL | undefined {
  if (!value.startsWith('https://') || /[\s\\]/.test(value)) return undefined;
  try {
    const url = new URL(value);
    const plain = url.protocol === 'https:' && url.username === '' && url.password === '';
    // A port would send the check to another server than the one that the host name says.
    return plain && url.port === '' ? url : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Reads what an author wrote for a video: the bare id, or a link they pasted from the address bar
 * or the share button. Anything that is not exactly a known id shape gives undefined, so no free
 * text reaches the address of a frame.
 */
export function parseVideoRef(
  provider: VideoProvider,
  value: string,
  hash?: string,
): VideoRef | undefined {
  const withHash = (id: string, own?: string): VideoRef | undefined => {
    const h = hash ?? own;
    if (!isVideoId(provider, id) || (h !== undefined && !isVimeoHash(h))) return undefined;
    return provider === 'vimeo' && h !== undefined ? { provider, id, hash: h } : { provider, id };
  };
  if (isVideoId(provider, value)) return withHash(value);
  const link = pastedLink(value);
  if (link === undefined) return undefined;
  if (provider === 'youtube') {
    const id = fromYoutubeLink(link);
    return id === undefined ? undefined : withHash(id);
  }
  const found = fromVimeoLink(link);
  return found === undefined ? undefined : withHash(found.id, found.hash);
}

/** Seconds from the start of a video, and where it stops. */
export interface VideoRange {
  readonly start?: number | undefined;
  readonly end?: number | undefined;
}

/** The origin that a video is embedded from. It is the one entry the frame-src of the page gets. */
export const embedOrigin = (provider: VideoProvider): string =>
  provider === 'youtube' ? ENV_NETWORK.youtubeEmbed : ENV_NETWORK.vimeoEmbed;

/**
 * The address of the player frame. Only numbers and the checked id reach it, and the privacy
 * variant of YouTube is the only one used. The click that creates the frame starts the video.
 */
export function embedUrl(ref: VideoRef, range: VideoRange = {}): string {
  if (ref.provider === 'youtube') {
    const query = new URLSearchParams({ rel: '0', playsinline: '1', autoplay: '1' });
    if (range.start !== undefined) query.set('start', String(Math.trunc(range.start)));
    if (range.end !== undefined) query.set('end', String(Math.trunc(range.end)));
    return `${ENV_NETWORK.youtubeEmbed}/embed/${ref.id}?${query.toString()}`;
  }
  const query = new URLSearchParams({ autoplay: '1', dnt: '1' });
  if (ref.hash !== undefined) query.set('h', ref.hash);
  const time = range.start === undefined ? '' : `#t=${String(Math.trunc(range.start))}s`;
  return `${ENV_NETWORK.vimeoEmbed}/video/${ref.id}?${query.toString()}${time}`;
}

/** The page of the video on its own site, for the link that works without the embed. */
export function watchUrl(ref: VideoRef, range: VideoRange = {}): string {
  if (ref.provider === 'youtube') {
    const time = range.start === undefined ? '' : `&t=${String(Math.trunc(range.start))}s`;
    return `${ENV_NETWORK.youtubeSite}/watch?v=${ref.id}${time}`;
  }
  return `${ENV_NETWORK.vimeoSite}/${ref.id}${ref.hash === undefined ? '' : `/${ref.hash}`}`;
}
