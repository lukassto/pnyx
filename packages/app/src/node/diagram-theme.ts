// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { contrastRatio, parseColor } from '@pnyx/render';
import type { DiagramTokens } from '@pnyx/render';

interface Rgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

const hex = (c: Rgb): string =>
  `#${[c.r, c.g, c.b]
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

const rgb = (value: string): Rgb => {
  return parseColor(value) ?? { r: 128, g: 128, b: 128, a: 1 };
};

/** `weight` of `a` mixed with `b`, as hex. */
const mix = (a: string, b: string, weight: number): string => {
  const x = rgb(a);
  const y = rgb(b);
  return hex({
    a: 1,
    r: x.r * weight + y.r * (1 - weight),
    g: x.g * weight + y.g * (1 - weight),
    b: x.b * weight + y.b * (1 - weight),
  });
};

/** The colour that reads best on `fill`: the theme background or its ink. */
const readable = (fill: string, t: DiagramTokens): string =>
  contrastRatio(rgb(t.bg), rgb(fill)) >= contrastRatio(rgb(t.ink), rgb(fill))
    ? hex(rgb(t.bg))
    : hex(rgb(t.ink));

/** Pie slices and scale colours: the accent, then the theme's other colours, then tints. */
const palette = (t: DiagramTokens): string[] =>
  [
    t.accent,
    t.accentAlt,
    t.good,
    mix(t.accent, t.muted, 0.55),
    t.bad,
    mix(t.accentAlt, t.muted, 0.55),
    mix(t.good, t.muted, 0.55),
    t.muted,
    mix(t.accent, t.ink, 0.5),
    mix(t.accentAlt, t.ink, 0.5),
    mix(t.good, t.ink, 0.5),
    t.dim,
  ].map((c) => hex(rgb(c)));

/** Colours of the quadrant chart, which Mermaid reads from its own variable names. */
function quadrantVariables(t: DiagramTokens): Record<string, string> {
  const c = (v: string): string => hex(rgb(v));
  return {
    quadrant1Fill: c(t.surface),
    quadrant2Fill: c(t.bgAlt),
    quadrant3Fill: c(t.bgAlt),
    quadrant4Fill: c(t.surface),
    quadrant1TextFill: c(t.ink),
    quadrant2TextFill: c(t.ink),
    quadrant3TextFill: c(t.ink),
    quadrant4TextFill: c(t.ink),
    quadrantPointFill: c(t.accent),
    quadrantPointTextFill: c(t.ink),
    quadrantXAxisTextFill: c(t.muted),
    quadrantYAxisTextFill: c(t.muted),
    quadrantTitleFill: c(t.ink),
    quadrantInternalBorderStrokeFill: c(t.line),
    quadrantExternalBorderStrokeFill: c(t.line),
  };
}

/** The `themeVariables` of Mermaid's `base` theme, every colour taken from the theme tokens. */
function themeVariables(t: DiagramTokens): Record<string, string> {
  const c = (v: string): string => hex(rgb(v));
  const variables: Record<string, string> = {
    fontFamily: t.fontBody,
    fontSize: '28px',
    background: c(t.bg),
    textColor: c(t.ink),
    primaryColor: c(t.surface),
    primaryTextColor: c(t.ink),
    primaryBorderColor: c(t.accent),
    secondaryColor: c(t.bgAlt),
    secondaryTextColor: c(t.ink),
    secondaryBorderColor: c(t.line),
    tertiaryColor: c(t.bgAlt),
    tertiaryTextColor: c(t.ink),
    tertiaryBorderColor: c(t.line),
    lineColor: c(t.muted),
    mainBkg: c(t.surface),
    nodeBorder: c(t.accent),
    nodeTextColor: c(t.ink),
    clusterBkg: c(t.bgAlt),
    clusterBorder: c(t.line),
    titleColor: c(t.ink),
    edgeLabelBackground: c(t.bg),
    noteBkgColor: c(t.bgAlt),
    noteTextColor: c(t.ink),
    noteBorderColor: c(t.line),
    actorBkg: c(t.surface),
    actorBorder: c(t.accent),
    actorTextColor: c(t.ink),
    actorLineColor: c(t.muted),
    signalColor: c(t.ink),
    signalTextColor: c(t.ink),
    labelBoxBkgColor: c(t.surface),
    labelBoxBorderColor: c(t.line),
    labelTextColor: c(t.ink),
    loopTextColor: c(t.ink),
    activationBkgColor: c(t.bgAlt),
    activationBorderColor: c(t.accent),
    sequenceNumberColor: readable(t.muted, t),
    taskBkgColor: c(t.accent),
    taskBorderColor: c(t.accent),
    taskTextColor: readable(t.accent, t),
    taskTextLightColor: readable(t.accent, t),
    taskTextDarkColor: c(t.ink),
    taskTextOutsideColor: c(t.ink),
    activeTaskBkgColor: c(t.accentAlt),
    activeTaskBorderColor: c(t.accentAlt),
    doneTaskBkgColor: c(t.muted),
    doneTaskBorderColor: c(t.muted),
    critBkgColor: c(t.bad),
    critBorderColor: c(t.bad),
    gridColor: c(t.line),
    sectionBkgColor: c(t.bgAlt),
    altSectionBkgColor: c(t.surface),
    sectionBkgColor2: c(t.bgAlt),
    todayLineColor: c(t.bad),
    attributeBackgroundColorOdd: c(t.surface),
    attributeBackgroundColorEven: c(t.bgAlt),
    pieTitleTextColor: c(t.ink),
    pieSectionTextColor: readable(t.accent, t),
    pieLegendTextColor: c(t.ink),
    pieStrokeColor: c(t.bg),
    pieOuterStrokeColor: c(t.bg),
    ...quadrantVariables(t),
  };
  palette(t).forEach((colour, i) => {
    variables[`pie${i + 1}`] = colour;
    variables[`cScale${i}`] = colour;
    variables[`cScaleLabel${i}`] = readable(colour, t);
    variables[`cScaleInv${i}`] = readable(colour, t);
  });
  return variables;
}

/**
 * Mermaid configuration from the theme tokens. Mermaid's `base` theme is the only one that takes
 * every colour from `themeVariables`. Text sizes are set for a 1920 px stage, because Mermaid's
 * defaults (16 px) would be unreadable once the diagram is scaled to the slide.
 */
export function mermaidConfig(t: DiagramTokens): Record<string, unknown> {
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: themeVariables(t),
    htmlLabels: false,
    deterministicIds: true,
    deterministicIDSeed: 'pnx',
    logLevel: 'fatal',
    fontFamily: t.fontBody,
    flowchart: {
      htmlLabels: false,
      curve: 'basis',
      nodeSpacing: 48,
      rankSpacing: 64,
      padding: 18,
      wrappingWidth: 420,
      useMaxWidth: false,
    },
    sequence: {
      actorFontSize: 26,
      noteFontSize: 24,
      messageFontSize: 24,
      width: 220,
      height: 64,
      boxMargin: 12,
      messageMargin: 44,
      useMaxWidth: false,
    },
    state: { useMaxWidth: false },
    er: { fontSize: 24, useMaxWidth: false },
    class: { useMaxWidth: false, htmlLabels: false },
    gantt: {
      fontSize: 24,
      barHeight: 40,
      barGap: 10,
      topPadding: 64,
      leftPadding: 100,
      sectionFontSize: 24,
      useMaxWidth: false,
    },
    journey: { useMaxWidth: false, taskFontSize: 22, width: 170, height: 70 },
    pie: { useMaxWidth: false, textPosition: 0.7 },
    quadrantChart: {
      chartWidth: 760,
      chartHeight: 560,
      titleFontSize: 32,
      quadrantLabelFontSize: 26,
      xAxisLabelFontSize: 24,
      yAxisLabelFontSize: 24,
      pointLabelFontSize: 24,
      pointTextPadding: 10,
      useMaxWidth: false,
    },
    timeline: { useMaxWidth: false, disableMulticolor: false },
    mindmap: { useMaxWidth: false, padding: 18 },
  };
}
