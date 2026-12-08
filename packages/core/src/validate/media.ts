// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { warningIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import type { Deck } from '../model/deck';
import { parseOrigin } from '../media/origin';

/** Hints for video and demo slides that are valid but likely not what the author wants. */
export function mediaIssues(deck: Deck): Issue[] {
  const issues: Issue[] = [];
  deck.slides.forEach((slide, index) => {
    const number = index + 1;
    if (slide.type === 'video') {
      if (slide.poster === undefined)
        issues.push(
          warningIssue(
            'E_LINT_VIDEO_NO_POSTER',
            { slide: number },
            { slide: number, path: 'poster' },
          ),
        );
      if (slide.autoplay === true && slide.src !== undefined && slide.muted !== true)
        issues.push(
          warningIssue(
            'E_LINT_VIDEO_AUTOPLAY_SOUND',
            { slide: number },
            { slide: number, path: 'autoplay' },
          ),
        );
      const seconds = slide.end === undefined ? 0 : slide.end - (slide.start ?? 0);
      if (seconds > DEFAULTS.media.longMinutes * 60)
        issues.push(
          warningIssue(
            'E_LINT_VIDEO_LONG',
            { slide: number, minutes: Math.round(seconds / 60) },
            { slide: number, path: 'end' },
          ),
        );
    }
    const target =
      slide.type === 'demo' && slide.mode === 'embed' && slide.url !== undefined
        ? parseOrigin(slide.url, DEFAULTS.text.url)
        : undefined;
    if (target !== undefined && !target.loopback)
      issues.push(
        warningIssue(
          'E_LINT_DEMO_FRAMING_UNKNOWN',
          { host: target.host },
          { slide: number, path: 'url' },
        ),
      );
  });
  return issues;
}
