// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Layout } from './registry';
import { agendaLayout } from './agenda';
import { cardsLayout } from './cards';
import { chartLayout } from './chart';
import { closingLayout } from './closing';
import { codeLayout } from './code';
import { compareLayout } from './compare';
import { demoLayout } from './demo';
import { diagramLayout } from './diagram';
import { imageLayout } from './image';
import { linksLayout } from './links';
import { listLayout } from './list';
import { qrLayout } from './qr';
import { sceneLayout } from './scene';
import { quoteLayout } from './quote';
import { sectionLayout } from './section';
import { statLayout } from './stat';
import { statementLayout } from './statement';
import { stepsLayout } from './steps';
import { tableLayout } from './table';
import { timelineLayout } from './timeline';
import { titleLayout } from './title';
import { videoLayout } from './video';

/** The built-in slide types as layouts. Projects and themes can override any of them. */
export const BUILTIN_LAYOUTS: readonly Layout[] = [
  titleLayout,
  agendaLayout,
  sectionLayout,
  statementLayout,
  statLayout,
  cardsLayout,
  compareLayout,
  stepsLayout,
  tableLayout,
  timelineLayout,
  quoteLayout,
  codeLayout,
  imageLayout,
  chartLayout,
  diagramLayout,
  linksLayout,
  listLayout,
  qrLayout,
  videoLayout,
  demoLayout,
  sceneLayout,
  closingLayout,
];
