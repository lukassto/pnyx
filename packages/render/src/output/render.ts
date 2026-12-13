// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, hasErrors, networkIssues, ok, planNetwork, warningIssue } from '@pnyx/core';
import type { Issue, NetworkPlan, Result } from '@pnyx/core';
import { buildDeckCss } from '../css/index';
import { diagramRequests } from '../diagram/request';
import type { DiagramRequest } from '../diagram/types';
import { DEFAULT_ICONS } from '../icons/registry';
import { unusedAssets } from '../images/resolve';
import { BUILTIN_LAYOUTS } from '../layouts/builtin';
import { htmlLayout } from '../layouts/html';
import { createLayoutRegistry } from '../layouts/registry';
import type { LayoutRegistry } from '../layouts/registry';
import { CHROME_CSS, DECK_RUNTIME_JS, NOTES_RUNTIME_JS, uiMessages } from '../runtime/bridge';
import type { RenderInput, RenderOutput } from '../types';
import { chooseMark } from '../watermark/choose';
import { cyrillicIssues, qrIssues } from './checks';
import { schemeColors } from './brand-head';
import { buildPageData } from './data';
import type { PageData } from './data';
import { extraCss, unknownPresets } from './extras';
import { collectFiles } from './files';
import { identity } from './identity';
import { createLayoutContext } from './layout-context';
import { buildPages } from './pages';
import { prepare, usesVideo } from './prepare';
import type { Prepared } from './prepare';
import { speakerFonts } from './speaker-fonts';
import { renderSlides } from './slides';
import { layoutStage, stageFor } from './stage';
import type { AspectName, Stage } from './stage';
import type { RenderedSlides } from './slides';

/** Layouts of this render: project, theme and built-in, with the html layout only when used. */
function layoutRegistryFor(input: RenderInput, ext: Prepared['ext']): LayoutRegistry {
  const builtin = input.deck.slides.some((slide) => slide.type === 'html')
    ? [...BUILTIN_LAYOUTS, htmlLayout]
    : BUILTIN_LAYOUTS;
  return createLayoutRegistry({
    project: [...(input.layouts?.list() ?? []), ...ext.project],
    theme: ext.theme,
    builtin,
  });
}

/** Problems found before any slide renders. */
function preRenderWarnings(
  input: RenderInput,
  prepared: Prepared,
  requests: ReadonlyMap<string, DiagramRequest>,
): Issue[] {
  const { deck, theme } = input;
  const keep = new Set([
    ...(theme.theme.fontFiles ?? []).map((font) => font.src),
    ...[...requests.keys()].map((id) => `diagrams/${id}.svg`),
  ]);
  return [
    ...theme.warnings,
    ...prepared.images.issues,
    ...prepared.issues,
    ...unusedAssets(
      input.assets ?? {},
      new Set([...prepared.images.used, ...prepared.videos.used]),
      keep,
    ),
    ...cyrillicIssues(deck, theme),
    ...qrIssues(deck),
  ];
}

/** Renders the slides of this deck with the layouts, icons and ports of this render call. */
function renderDeckSlides(
  input: RenderInput,
  prepared: Prepared,
  requests: ReadonlyMap<string, DiagramRequest>,
  stage: Stage,
  registry: LayoutRegistry,
  view: { network: NetworkPlan; live: boolean },
): RenderedSlides {
  const { deck, theme } = input;
  const { images, ext } = prepared;
  const ctx = createLayoutContext({
    input,
    lang: deck.meta.lang,
    stage: layoutStage(stage),
    icons: input.icons ?? ext.icons ?? DEFAULT_ICONS,
    images,
    videos: prepared.videos,
    network: view.network,
    live: view.live,
    diagrams: requests,
  });
  const logoPath = deck.meta.brand?.logo ?? theme.theme.brand?.logo;
  const mark = chooseMark(input.options?.watermark, deck.meta.lang);
  return renderSlides({
    deck,
    theme: theme.theme,
    ctx,
    registry,
    looks: prepared.looks,
    level: prepared.level,
    logo: logoPath === undefined ? undefined : images.resolve(logoPath),
    video: prepared.videoUrl,
    ...(mark === undefined ? {} : { mark }),
  });
}

/** The data both pages embed, with the trust record and the colour scheme the page opens in. */
function pageDataFor(
  input: RenderInput,
  prepared: Prepared,
  rendered: RenderedSlides,
  stage: Stage,
  plan: NetworkPlan,
): PageData {
  const { deck, theme } = input;
  const { record } = prepared.ext;
  const options = input.options ?? {};
  return buildPageData({
    deck,
    steps: rendered.steps,
    trust: {
      level: prepared.level,
      cssBytes: record.cssBytes,
      cssRules: record.cssRules,
      layouts: record.layouts,
      scripts: record.scripts,
    },
    aspect:
      stage.fill === undefined
        ? { w: stage.w, h: stage.h }
        : { w: stage.w, h: stage.h, fill: stage.fill },
    themeName: theme.name,
    scheme: (theme.theme.mode === 'dark') !== (options.scheme === 'alt') ? 'dark' : 'light',
    ui: uiMessages(deck.meta.lang),
    watermark: options.watermark !== false,
    network: plan.allowed,
    generator: identity(),
  });
}

/**
 * The slides as the speaker page holds them. A deck without video or demo slides has the same
 * markup on both pages. Otherwise the slides render again without the live parts, so the speaker
 * page never carries a video file or the address of a frame.
 */
function speakerSections(
  input: RenderInput,
  prepared: Prepared,
  requests: ReadonlyMap<string, DiagramRequest>,
  stage: Stage,
  registry: LayoutRegistry,
  rendered: RenderedSlides,
  plan: NetworkPlan,
): RenderedSlides['sections'] {
  const media = input.deck.slides.some((slide) => slide.type === 'video' || slide.type === 'demo');
  if (!media) return rendered.sections;
  return renderDeckSlides(input, prepared, requests, stage, registry, {
    network: plan,
    live: false,
  }).sections;
}

/**
 * The network plan of this render. A deck that runs its own scripts (`custom`) never gets a frame:
 * the accepted hosts are ignored and its slides become links, with a warning.
 */
function networkFor(
  input: RenderInput,
  level: Prepared['level'],
): { plan: NetworkPlan; refused: Issue[] } {
  const accept = input.options?.network?.accept ?? [];
  const asked = planNetwork(input.deck, accept, input.options?.network?.sources);
  if (level !== 'custom' || asked.allowed.length === 0) return { plan: asked, refused: [] };
  const refused = warningIssue(
    'E_TRUST_NET_CUSTOM_REFUSED',
    { hosts: asked.allowed.join(', ') },
    { path: 'trust' },
  );
  return { plan: { ...planNetwork(input.deck, []), invalid: asked.invalid }, refused: [refused] };
}

/** The stage of a render. An explicit typeScale wins over a density, a density over the theme's typeScale. */
function stageOf(input: RenderInput, aspect: AspectName): Stage {
  const meta = input.deck.meta;
  const options = input.options ?? {};
  const typeScale =
    options.typeScale ??
    meta.typeScale ??
    (meta.density === undefined ? input.theme.theme.typeScale : undefined);
  return stageFor(aspect, { size: options.size, typeScale, density: meta.density });
}

/** Turns a deck and a resolved theme into the files of the static deck and notes pages. */
export function renderDeck(input: RenderInput): Result<RenderOutput, Issue[]> {
  const { deck, theme } = input;
  const options = input.options ?? {};
  const single = options.singleFile === true;
  const aspectName = options.aspect ?? deck.meta.aspect ?? theme.theme.aspect;
  const stage = stageOf(input, aspectName);

  const prepared = prepare(input, single);
  const { images, ext } = prepared;
  const requests = new Map(diagramRequests(deck, theme, options).map((r) => [r.slide, r] as const));
  const registry = layoutRegistryFor(input, ext);
  const { plan, refused } = networkFor(input, prepared.level);
  const rendered = renderDeckSlides(input, prepared, requests, stage, registry, {
    network: plan,
    live: true,
  });
  const { sections } = rendered;
  const noticed = [...networkIssues(plan), ...refused];
  const blocking = [
    ...rendered.errors,
    ...images.issues.filter((issue) => issue.severity === 'error'),
    ...prepared.issues.filter((issue) => issue.severity === 'error'),
    ...noticed.filter((issue) => issue.severity === 'error'),
  ];
  if (hasErrors(blocking)) return fail(blocking);

  const css = `${buildDeckCss(theme, {
    fonts: single ? 'inline' : 'files',
    aspect: aspectName,
    stage,
    layouts: registry,
    extra: extraCss(sections, rendered.backgrounds, ext.css, rendered.css),
  })}\n${CHROME_CSS}`;
  const pages = buildPages({
    lang: deck.meta.lang,
    theme: theme.name,
    aspect: aspectName,
    stage,
    density: stage.density,
    scheme: options.scheme ?? 'primary',
    print: options.print === true,
    liveReload: options.liveReload === true,
    media: usesVideo(deck, prepared.looks),
    frameSrc: plan.allowed,
    data: pageDataFor(input, prepared, rendered, stage, plan),
    css,
    sections,
    speakerSections: speakerSections(input, prepared, requests, stage, registry, rendered, plan),
    speakerFonts: speakerFonts(theme.fonts),
    extraScripts: ext.scripts,
    singleFile: single,
    assetBase: options.assetBase,
    brand: schemeColors(theme.theme, options.scheme ?? 'primary'),
    transition: theme.theme.motion?.transition,
  });
  return ok({
    files: collectFiles({
      ...pages,
      css,
      deckJs: DECK_RUNTIME_JS,
      notesJs: NOTES_RUNTIME_JS,
      fonts: [...theme.fonts, ...speakerFonts(theme.fonts)],
      singleFile: single,
    }),
    entry: 'index.html',
    notes: 'notes.html',
    warnings: [
      ...preRenderWarnings(input, prepared, requests),
      ...rendered.warnings,
      ...unknownPresets(sections, css),
      ...noticed.filter((issue) => issue.severity !== 'error'),
    ],
    network: {
      accepted: plan.allowed,
      unused: plan.unused,
      blocked: plan.blocked,
    },
  });
}
