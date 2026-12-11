// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { DEFAULTS } from '../config/defaults';
import { parseOrigin } from '../media/origin';
import { VIDEO_ID_RULE, isVimeoHash, parseVideoRef } from '../media/video-ref';
import type { VideoProvider } from '../media/video-ref';
import { addCustom, inline, localRef, plain } from './primitives';
import type { IssueSink } from './primitives';
import { frameFields } from './slides-visual';
import { commandText } from './command';

const T = DEFAULTS.text;
const W = DEFAULTS.words;
const M = DEFAULTS.media;

const slideTitle = inline(T.title, W.title);

/** The id of a video, or a link to it. The slide keeps what was written, the renderer reads the id. */
const videoRef = (provider: VideoProvider): z.ZodString =>
  z
    .string()
    .min(1)
    .max(T.url)
    .superRefine((value, ctx) => {
      if (parseVideoRef(provider, value) === undefined)
        addCustom(ctx, 'E_SCHEMA_VIDEO_ID', { provider, rule: VIDEO_ID_RULE[provider] });
    });

/** An address to open: https, or http on this computer. */
const demoUrl = z
  .string()
  .min(1)
  .max(T.url)
  .superRefine((value, ctx) => {
    if (parseOrigin(value, T.url) === undefined) addCustom(ctx, 'E_SCHEMA_DEMO_URL');
  });

/** A video from a file, YouTube or Vimeo. Exactly one source is set. */
export const videoShape = {
  title: slideTitle.optional(),
  src: localRef.optional(),
  youtube: videoRef('youtube').optional(),
  vimeo: videoRef('vimeo').optional(),
  /** The hash of an unlisted Vimeo video, the part after the id in its link. */
  hash: z.string().min(1).max(M.maxHashLength).optional(),
  poster: localRef.optional(),
  start: z.number().int().min(0).max(M.maxSeconds).optional(),
  end: z.number().int().min(1).max(M.maxSeconds).optional(),
  autoplay: z.boolean().optional(),
  muted: z.boolean().optional(),
  loop: z.boolean().optional(),
  caption: inline(T.caption, W.caption).optional(),
  ...frameFields,
};

interface VideoFields {
  src?: string | undefined;
  youtube?: string | undefined;
  vimeo?: string | undefined;
  hash?: string | undefined;
  start?: number | undefined;
  end?: number | undefined;
  autoplay?: boolean | undefined;
}

/** One source, a known file type, a plain range and no autoplay on the player of a site. */
export function checkVideo(value: VideoFields, ctx: IssueSink): void {
  const sources = [value.src, value.youtube, value.vimeo].filter((s) => s !== undefined);
  if (sources.length !== 1) addCustom(ctx, 'E_SCHEMA_VIDEO_SOURCE', { count: sources.length });
  if (value.src !== undefined && !/\.(?:mp4|webm)$/i.test(value.src))
    addCustom(ctx, 'E_SCHEMA_VIDEO_FORMAT', { src: value.src }, ['src']);
  const remote = value.youtube !== undefined ? 'YouTube' : value.vimeo !== undefined ? 'Vimeo' : '';
  if (value.autoplay === true && remote !== '')
    addCustom(ctx, 'E_SCHEMA_VIDEO_AUTOPLAY', { provider: remote }, ['autoplay']);
  if (value.hash !== undefined && (value.vimeo === undefined || !isVimeoHash(value.hash)))
    addCustom(
      ctx,
      'E_SCHEMA_VIDEO_ID',
      { provider: 'vimeo', rule: 'hex digits after a Vimeo id' },
      ['hash'],
    );
  if (value.end !== undefined && value.end <= (value.start ?? 0))
    addCustom(ctx, 'E_SCHEMA_VIDEO_RANGE', { start: value.start ?? 0, end: value.end }, ['end']);
}

/** Something to do live: open a page, show it in the deck, or switch to a program. */
export const demoShape = {
  title: slideTitle.optional(),
  kicker: inline(T.kicker).optional(),
  url: demoUrl.optional(),
  mode: z.enum(M.demoModes).optional(),
  /** The name of a program to switch to. It is shown as a cue and never started. */
  app: plain(T.label).optional(),
  text: inline(T.subtitle, W.subtitle).optional(),
  /** A command to type during the demo, shown calmly in monospace with a prompt. Display only. */
  command: commandText.optional(),
  qr: z.boolean().optional(),
};

interface DemoFields {
  url?: string | undefined;
  app?: string | undefined;
  mode?: 'window' | 'embed' | undefined;
  qr?: boolean | undefined;
}

/** A target to go to, an address for the embed, and a public address for the QR code. */
export function checkDemo(value: DemoFields, ctx: IssueSink): void {
  if (value.url === undefined && value.app === undefined) addCustom(ctx, 'E_SCHEMA_DEMO_TARGET');
  if (value.mode === 'embed' && value.url === undefined)
    addCustom(ctx, 'E_SCHEMA_DEMO_EMBED_URL', {}, ['mode']);
  if (value.qr !== true) return;
  const parsed = value.url === undefined ? undefined : parseOrigin(value.url, T.url);
  if (parsed?.public !== true) addCustom(ctx, 'E_SCHEMA_DEMO_QR', {}, ['qr']);
}
