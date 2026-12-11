// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { warningIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import type { Slide } from '../schema/slide';
import { countWords } from '../schema/primitives';

const W = DEFAULTS.words;

/**
 * Warnings for a `steps` flow: ring texts above the word count that fits a ring card (the browser
 * lint still reports a real overflow), and drive fields that change nothing.
 */
export function flowWarnings(slide: Slide, number: number): Issue[] {
  if (slide.type !== 'steps') return [];
  const out: Issue[] = [];
  if (slide.flow === 'cycle')
    slide.steps.forEach((step, index) => {
      const count = step.text === undefined ? 0 : countWords(step.text);
      if (count > W.stepCycleDescription)
        out.push(
          warningIssue(
            'E_SCHEMA_STEPS_CYCLE_WORDS',
            { step: index + 1, count, max: W.stepCycleDescription },
            { slide: number, path: `steps[${index}].text` },
          ),
        );
    });
  const lit = slide.animate === 'pulse' || slide.animate === 'travel';
  const timed = slide.interval !== undefined || slide.repeat !== undefined;
  if ((slide.drive !== undefined && !lit) || (timed && slide.drive !== 'auto'))
    out.push(warningIssue('E_SCHEMA_STEPS_DRIVE', {}, { slide: number, path: 'drive' }));
  return out;
}
