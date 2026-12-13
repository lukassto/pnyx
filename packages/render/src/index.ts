// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/render`. Pure: a deck and a theme in, files out. No file system, no DOM.
export { renderDeck } from './output/render';
/** The canvas of a `fill` stage in a window, as the deck runtime computes it. */
export { fillCanvas } from '@pnyx/runtime';
export { resolveTheme } from './theme/resolve';
export type { ThemeOverrides } from './theme/resolve';
export { BUILTIN_THEMES } from './theme/builtin/index';
export type { BuiltinThemeName } from './theme/builtin/index';
export { compileThemeCss } from './theme/compile';
export type { CompileOptions } from './theme/compile';
export { checkContrast, CONTRAST_PAIRS } from './theme/contrast';
export type { ContrastResult } from './theme/contrast';
export { contrastRatio, parseColor } from './theme/color';
export { createLayoutRegistry } from './layouts/registry';
export type { Layout, LayoutLayers, LayoutRegistry, LayoutSource } from './layouts/registry';
export type { ImageRef, LayoutContext } from './layouts/context';
export { BUILTIN_LAYOUTS } from './layouts/builtin';
export { createIconRegistry, DEFAULT_ICONS } from './icons/registry';
export type { IconRegistry } from './icons/registry';
export { RUNTIME_PRESETS, animationCss } from './css/animations';
export type { AnimationPreset } from './css/animations';
export { FONT_MANIFEST } from './fonts/manifest';
export { qrSvg } from './qr/index';
export { frameSourcesOf } from './csp/policy';
// Scripts that the pnyx servers add to the pages they serve, never to a build.
export { EDIT_RUNTIME_JS, SYNC_RUNTIME_JS } from './runtime/bridge';
export { html, esc } from './html/safe';
export type { Html } from './html/safe';
export type {
  AssetMap,
  CodeToken,
  HighlightPort,
  OutputFile,
  RenderInput,
  RenderOptions,
  RenderOutput,
  ResolvedFont,
  ResolvedTheme,
  TokenKind,
} from './types';
// Extensibility: theme packs, project files, template layouts, icon packs, animation presets.
export { applyTheme } from './extend/apply-theme';
export { assembleExtensions } from './extend/assemble';
export type { Assembled } from './extend/assemble';
export { createTemplateLayout } from './extend/template-layout';
export type { MadeLayout } from './extend/template-layout';
export type { ExtensionFiles, TemplateLayoutSource, ThemePack } from './extend/types';
export { iconPackFromSvg } from './icons/pack';
export type { IconPack } from './icons/pack';
export { LUCIDE_PACK } from './icons/lucide';
export { KEYFRAME_PRESETS, KNOWN_PRESETS } from './css/presets';
export { htmlLayout } from './layouts/html';
// Diagrams: the caller draws them first, then passes a lookup as `RenderInput.diagrams`.
export { diagramKey, diagramRequests } from './diagram/request';
export { DIAGRAM_ID_ROOT } from './layouts/diagram';
export type { DiagramPort, DiagramRequest, DiagramTokens } from './diagram/types';
// The corner mark.
export { checkSceneSlide } from './scene/check';
