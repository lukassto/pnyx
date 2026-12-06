// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/core/schema`: the Zod schemas and JSON Schema generation.
export { BatchSchema, OperationSchema } from '../ops/schema';
export { DeckSchema } from './deck';
export type { DeckInput } from './deck';
export { generateJsonSchemas } from './json-schema';
export type { JsonSchemaDocument, JsonSchemas } from './json-schema';
export { DeckMetaSchema } from './meta';
export type { DeckMeta, DeckMetaInput } from './meta';
export { SLIDE_SHAPES, SLIDE_TYPES, SlideSchema, slideKeyOrder } from './slide';
export type { Slide, SlideInput, SlideType } from './slide';
export type { SlideId } from './primitives';
export { TemplateSchema, VariableValuesSchema } from './template';
export type { Template, TemplateVariable } from './template';
export { THEME_COLOR_KEYS, ThemeSchema } from './theme';
export type { Theme } from './theme';
export { ComponentDefSchema, LayoutDefSchema } from './layout-def';
export { classList, slideStyle } from './extend';
