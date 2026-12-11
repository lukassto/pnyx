// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type {
  ApplyOperationsInput,
  ApplyOperationsOutput,
  LintOutput,
  LoadedDeck,
  RenderImagesOutput,
} from '@pnyx/app';
import type { Problem, Res } from './errors';

export type { LoadedDeck };
type ApplyRequest = ApplyOperationsInput;
type ApplyResult = ApplyOperationsOutput;
type LintResult = LintOutput;
type ShotsResult = RenderImagesOutput;

interface InitRequest {
  readonly dir: string;
  readonly template?: string | undefined;
  readonly theme?: string | undefined;
  readonly title?: string | undefined;
  readonly brief?:
    { readonly request?: string | undefined; readonly look?: string | undefined } | undefined;
}

interface ValidateResult {
  readonly file: string;
  readonly warnings: readonly Problem[];
}

interface BuildRequest {
  readonly deck: string | undefined;
  readonly output: string;
  readonly singleFile: boolean;
  readonly noLint: boolean;
}

interface BuildResult {
  readonly output: string;
  readonly files: readonly { path: string; bytes: number }[];
  readonly warnings: readonly Problem[];
  readonly lint: 'passed' | 'unavailable' | 'off';
}

interface ShotsRequest {
  readonly deck: string | undefined;
  /** One slide id, or all slides when absent. */
  readonly slide: string | undefined;
  /** Several slide ids, rendered alone instead of the whole deck. */
  readonly ids?: readonly string[] | undefined;
  /** Browser window of each image. A missing side follows the deck aspect ratio. */
  readonly viewport?: { readonly width?: number; readonly height?: number } | undefined;
  readonly contactSheet: boolean;
}

interface LayoutInfo {
  readonly type: string;
  readonly source: 'builtin' | 'project';
  readonly fields: readonly string[];
  readonly invalid?: string | undefined;
}

interface TemplateInfo {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly origin: 'project' | 'user' | 'builtin';
  readonly variables: readonly string[];
}

export interface TemplateDetail extends TemplateInfo {
  /** Slide ids and types of the template deck. */
  readonly slides: readonly { id: string; type: string }[];
}

/**
 * Everything the tools need from the outside. The composition root wires it to the services of
 * `@pnyx/app`. Tests pass an in-memory implementation.
 */
export interface DeckServices {
  init(
    input: InitRequest,
  ): Promise<
    Res<{ dir: string; template: string; files: readonly { path: string; bytes: number }[] }>
  >;
  load(deck: string | undefined): Promise<Res<LoadedDeck>>;
  apply(input: ApplyRequest): Promise<Res<ApplyResult>>;
  validate(input: { deck: string | undefined; strict: boolean }): Promise<Res<ValidateResult>>;
  lint(input: { deck: string | undefined }): Promise<Res<LintResult>>;
  build(input: BuildRequest): Promise<Res<BuildResult>>;
  /** Whether a path exists, and removing a folder that a failed build left behind. */
  exists(path: string): Promise<boolean>;
  remove(path: string): Promise<Res<void>>;
  shots(input: ShotsRequest): Promise<Res<ShotsResult>>;
  layouts(dir: string): Promise<readonly LayoutInfo[]>;
  templates(): Promise<readonly TemplateInfo[]>;
  template(name: string): Promise<Res<TemplateDetail>>;
}

export interface ServerOptions {
  readonly version: string;
  /** Absolute workspace root and home folder. Output never shows them: paths read relative. */
  readonly hidePaths?: readonly string[];
  /** Highest trust level a batch may reach. */
  readonly maxTrust: 'strict' | 'extended' | 'custom';
}
