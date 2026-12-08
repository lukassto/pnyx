// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { ENV_NETWORK } from '../config/generated';
import { errorIssue, warningIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import type { Deck } from '../model/deck';
import type { Slide } from '../schema/slide';
import { parseOrigin } from './origin';
import { embedOrigin, parseVideoRef } from './video-ref';

/** The names a person can give instead of an origin. */
const PRESETS: Readonly<Record<string, string>> = {
  youtube: ENV_NETWORK.youtubeEmbed,
  vimeo: ENV_NETWORK.vimeoEmbed,
};

/** True for the names `youtube` and `vimeo`, which a project config file may use. */
export const isPresetName = (entry: string): boolean => Object.hasOwn(PRESETS, entry);

/** The preset name of an origin, or the origin itself, for the fix hint of a message. */
const presetOf = (origin: string): string =>
  Object.entries(PRESETS).find(([, value]) => value === origin)?.[0] ?? origin;

/** The origin of one accepted entry: a preset name or an exact origin. Undefined for anything else. */
export function acceptedOrigin(entry: string): string | undefined {
  if (Object.hasOwn(PRESETS, entry)) return PRESETS[entry];
  const parsed = parseOrigin(entry, DEFAULTS.text.url);
  // An entry names a host and a port, never a page: a path would suggest a narrower grant than the policy gives.
  return parsed?.rest === '' ? parsed.origin : undefined;
}

/** The player origin of a video slide, only when its id is one that the site really has. */
function videoOrigin(slide: Extract<Slide, { type: 'video' }>): string | undefined {
  if (slide.youtube !== undefined)
    return parseVideoRef('youtube', slide.youtube) === undefined
      ? undefined
      : embedOrigin('youtube');
  if (slide.vimeo === undefined) return undefined;
  return parseVideoRef('vimeo', slide.vimeo, slide.hash) === undefined
    ? undefined
    : embedOrigin('vimeo');
}

/** Where a slide wants to load content from, or undefined when it loads nothing. */
export function slideOrigin(slide: Slide): string | undefined {
  if (slide.type === 'video') return videoOrigin(slide);
  if (slide.type !== 'demo' || slide.mode !== 'embed' || slide.url === undefined) return undefined;
  return parseOrigin(slide.url, DEFAULTS.text.url)?.origin;
}

/** What a deck needs from the network and what its owner accepted. */
export interface NetworkPlan {
  /** Origins the deck can load from: used by a slide and accepted. They become the `frame-src`. */
  readonly allowed: readonly string[];
  /** Origins that slides use and nobody accepted. Those slides show a link. */
  readonly blocked: readonly string[];
  /** Accepted origins that no slide uses. */
  readonly unused: readonly string[];
  /** Entries of the accepted list that are not valid, as written. */
  readonly invalid: readonly string[];
  /** Where each accepted origin came from, such as "the flag --accept-network". */
  readonly sourceOf: ReadonlyMap<string, string>;
  /** Where each blocked origin is used: slide number (1-based) and the field. */
  readonly blockedAt: ReadonlyMap<string, readonly { slide: number; path: string }[]>;
}

const unique = (values: readonly string[]): string[] => [...new Set(values)];

/** Splits what the deck uses from what the owner accepted. Pure: the same inputs, the same plan. */
export function planNetwork(
  deck: Deck,
  accept: readonly string[],
  sources: Readonly<Record<string, string>> = {},
): NetworkPlan {
  const origins = accept.map((entry) => [entry, acceptedOrigin(entry)] as const);
  const sourceOf = new Map<string, string>();
  for (const [entry, origin] of origins)
    if (origin !== undefined && !sourceOf.has(origin) && Object.hasOwn(sources, entry))
      sourceOf.set(origin, sources[entry] ?? '');
  const accepted = unique(origins.flatMap(([, origin]) => (origin === undefined ? [] : [origin])));
  const used = new Map<string, { slide: number; path: string }[]>();
  deck.slides.forEach((slide, index) => {
    const origin = slideOrigin(slide);
    if (origin === undefined) return;
    const path =
      slide.type === 'video' ? (slide.youtube === undefined ? 'vimeo' : 'youtube') : 'url';
    used.set(origin, [...(used.get(origin) ?? []), { slide: index + 1, path }]);
  });
  const blocked = [...used.keys()].filter((origin) => !accepted.includes(origin));
  return {
    allowed: [...used.keys()].filter((origin) => accepted.includes(origin)),
    blocked,
    unused: accepted.filter((origin) => !used.has(origin)),
    invalid: origins.flatMap(([entry, origin]) => (origin === undefined ? [entry] : [])),
    sourceOf,
    blockedAt: new Map(blocked.map((origin) => [origin, used.get(origin) ?? []])),
  };
}

/** True when a slide may load its content: it needs nothing, or its origin was accepted. */
export const slideLoads = (plan: NetworkPlan, slide: Slide): boolean => {
  const origin = slideOrigin(slide);
  return origin !== undefined && plan.allowed.includes(origin);
};

const describe = (plan: NetworkPlan, origin: string): string => {
  const source = plan.sourceOf.get(origin);
  return source === undefined ? origin : `${origin} (from ${source})`;
};

/** The notices of a plan: invalid entries as errors, the rest as warnings with the slide where it helps. */
export function networkIssues(plan: NetworkPlan): Issue[] {
  const issues: Issue[] = plan.invalid.map((host) =>
    errorIssue('E_TRUST_NET_HOST_INVALID', { host }, { path: 'network.accept' }),
  );
  for (const [origin, places] of plan.blockedAt)
    for (const { slide, path } of places)
      issues.push(
        warningIssue(
          'E_TRUST_NET_NOT_ACCEPTED',
          { slide, host: origin, preset: presetOf(origin) },
          { slide, path },
        ),
      );
  if (plan.allowed.length > 0)
    issues.push(
      warningIssue(
        'E_TRUST_NET_ACCEPTED',
        { hosts: plan.allowed.map((host) => describe(plan, host)).join(', ') },
        { path: 'network' },
      ),
    );
  for (const host of plan.unused)
    issues.push(warningIssue('E_TRUST_NET_UNUSED', { host }, { path: 'network.accept' }));
  return issues;
}
