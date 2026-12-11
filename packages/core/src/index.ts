// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/core`. Pure functions on plain data: no file system, no DOM, no clock.
export { DEFAULTS } from './config/defaults';
export type { Issue, Severity } from './issues/types';
export { errorIssue, hasErrors, warningIssue } from './issues/make';
export { ISSUE_CODES } from './messages/codes';
export type { IssueCode } from './messages/codes';
export { CATALOG } from './messages/catalog';
export { renderErrorCodesDoc } from './messages/docs';
export { FILE_KINDS, KINDS, parsePnyxFile, serializePnyxFile } from './files/pnyx-file';
export type { FileKind, PnyxFile } from './files/pnyx-file';
export { DESIGN_KINDS } from './files/kinds';
export type { DesignKind } from './files/kinds';
export { addPnyxHeader, hasPnyxHeader } from './files/header-text';
export { MarksPayload, SessionPayload, SettingsPayload } from './files/schemas';
export { migrateFrontmatter } from './migrate/migrate';
export type { Migrated } from './migrate/migrate';
export type { Deck } from './model/deck';
export { applyOperations } from './ops/apply';
export type { ApplyOutcome, DiffSummary } from './ops/apply';
export { operationIssues } from './ops/issues';
export type { Batch, Operation } from './ops/schema';
export { parseDeck, parseDeckPartial } from './parse/parse-deck';
export type { ParsedDeck, PartialDeck } from './parse/parse-deck';
export { serializeDeck } from './parse/serialize';
export { fail, ok } from './result';
export type { Result } from './result';
export { generateJsonSchemas } from './schema/json-schema';
export type { SlideId } from './schema/primitives';
export type { DeckMeta } from './schema/meta';
export type { Slide, SlideInput, SlideType } from './schema/slide';
export { SLIDE_TYPES } from './schema/slide';
export { commonSlideFields, describeSlideTypes } from './schema/describe';
export { limitLines } from './schema/limit-lines';
export type { FieldDescription, SlideTypeDescription } from './schema/describe';
export type { Template, TemplateVariable } from './schema/template';
export type { Theme } from './schema/theme';
export { formatSlideNumber, layerShowsOn } from './schema/design';
export type { LayerItem, ThemeMotion } from './schema/design';
export { highlightedColumns } from './schema/slides-b';
export { instantiateTemplate } from './template/apply';
export { inlineToPlain, parseInline } from './text/inline';
export type { InlineNode, InlineProblem, InlineResult } from './text/inline';
export { isLocalRef, isSafeUrl } from './text/url';
export { checkDeckInput as validateDeckInput, validateDeck } from './validate/deck';
export type { CheckedDeck, ValidationReport } from './validate/deck';
export { validateTheme, validateTemplate } from './validate/files';
export { parseBackground } from './schema/extend';
export type { Background, TrustLevel } from './schema/extend';
export type { LayoutDef, ComponentDef } from './schema/layout-def';
export { EXTENDED_SLIDE_TYPES } from './schema/slide';
export type { ExtendedSlideType } from './schema/slide';
export { validateLayoutDef } from './validate/files';
export { effectiveTrust, isFreeMode, trustIssues, trustOf, trustRank } from './validate/trust';
export type { OwnerTrust } from './validate/trust';
export { findPlaceholder } from './validate/placeholder';
export { resolveLook } from './model/look';
export type { Look } from './model/look';
export { describeSanitizer, sanitizeHtml } from './sanitize/index';
export type { SanitizerReference } from './sanitize/index';
export { sanitizeSvg } from './sanitize/svg';
export type { SvgResult } from './sanitize/svg';
export { chartLabel, chartNumber, chartSeries, resolveHighlight } from './chart/data';
export type { ChartHighlight, ChartInput, ChartScalar, ChartSeries } from './chart/data';
export { checkDiagramSource } from './diagram/source';
export type { DiagramCheck, DiagramKind } from './diagram/source';
export { parseFlow } from './diagram/flow-parse';
export type { FlowParse } from './diagram/flow-parse';
export type {
  FlowDirection,
  FlowEdge,
  FlowGraph,
  FlowGroup,
  FlowNode,
  FlowShape,
} from './diagram/flow-types';
export { highestLine, parseHighlightSpec, stepsOfLine } from './text/highlight-spec';
export type { HighlightSpec, LineRange } from './text/highlight-spec';
export { CODE_FIT, codeLineWidth, fitCode, titleLinesOf } from './text/code-fit';
export type { CodeFit, CodeFitInput } from './text/code-fit';
export { parseCalloutLines } from './schema/code-check';
export type { SanitizeProblem, SanitizeResult } from './sanitize/index';
export { scopeCss } from './css/scope';
export type { CssProblem, ScopeOptions, ScopeResult } from './css/scope';
export {
  checkLayoutData,
  expandComponentTags,
  parseTemplate,
  renderTemplate,
} from './layout-lang/index';
export type {
  RenderedTemplate,
  TemplateData,
  TemplateHost,
  TemplateProblem,
} from './layout-lang/index';
export { escapeHtml } from './text/escape';
export { CUE_KINDS, parseNotes, spokenWordCount } from './notes/cues';
export type { CueKind, NoteSegment, ParsedNotes } from './notes/cues';
export { slideFiles } from './media/files';
export type { SlideFiles } from './media/files';
export { embedOrigin, embedUrl, parseVideoRef, watchUrl } from './media/video-ref';
export type { VideoProvider, VideoRange, VideoRef } from './media/video-ref';
export { parseOrigin } from './media/origin';
export type { ParsedOrigin } from './media/origin';
export {
  acceptedOrigin,
  isPresetName,
  networkIssues,
  planNetwork,
  slideLoads,
  slideOrigin,
} from './media/network';
export type { NetworkPlan } from './media/network';
export { SCENE_LIMITS } from './config/scene-limits';
export type { SceneFields } from './schema/scene';
