// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Deck, Theme } from '@pnyx/core';
import type { LintReport } from '@pnyx/lint';
import type {
  AssetMap,
  BuiltinThemeName,
  DiagramRequest,
  HighlightPort,
  RenderInput,
  RenderOptions,
  RenderOutput,
  ResolvedTheme,
  ThemeOverrides,
  ThemePack,
} from '@pnyx/render';
import type { Res } from './errors';
import type { FormatDef } from './services/formats';
import type { TrustPort } from './ports-trust';

/** One entry of a folder listing. */
export interface DirEntry {
  readonly name: string;
  readonly kind: 'file' | 'dir' | 'other';
}

/** Options of a file write. */
export interface WriteOptions {
  /** POSIX permission bits of the new file, for example 0o600 for a file with a token. */
  readonly mode?: number;
}

/**
 * File access confined to one root. Paths are relative to the root with `/` as separator, or
 * absolute inside the root. Anything that resolves outside, also through a link, is an error value.
 */
export interface FsPort {
  /** Native absolute path of the root, for messages and for tools that need real paths. */
  readonly root: string;
  readText(path: string): Promise<Res<string>>;
  readBytes(path: string): Promise<Res<Uint8Array>>;
  writeText(path: string, text: string, options?: WriteOptions): Promise<Res<void>>;
  writeBytes(path: string, bytes: Uint8Array, options?: WriteOptions): Promise<Res<void>>;
  exists(path: string): Promise<boolean>;
  list(path: string): Promise<Res<readonly DirEntry[]>>;
  makeDir(path: string): Promise<Res<void>>;
  remove(path: string): Promise<Res<void>>;
  /** Native absolute path after the confinement check. */
  absolute(path: string): Promise<Res<string>>;
}

/** The only source of time for services, so tests can fix it. */
export interface ClockPort {
  now(): number;
}

/** Progress and warnings for the person at the terminal. Never part of the result data. */
export interface LogPort {
  /** One line per step, shown on stderr. */
  step(text: string): void;
  warn(text: string): void;
}

/** Draws the Mermaid diagrams of a deck, by slide id. Absent: diagram slides keep a placeholder. */
export interface DiagramDrawPort {
  draw(requests: readonly DiagramRequest[]): Promise<Res<ReadonlyMap<string, string>>>;
}

/** Turns decks and themes into HTML. Pure, so services never import the renderer directly. */
export interface RendererPort {
  resolveTheme(
    theme: Theme | BuiltinThemeName,
    overrides?: ThemeOverrides,
    assets?: AssetMap,
  ): Res<ResolvedTheme>;
  /** A theme pack laid over a deck, see `applyTheme` in the render API. */
  applyTheme(
    deck: Deck,
    pack: ThemePack,
    base?: Omit<RenderInput, 'deck' | 'theme' | 'pack'>,
  ): Res<RenderInput>;
  render(input: RenderInput): Res<RenderOutput>;
  highlight(): Promise<HighlightPort | undefined>;
}

interface PageSize {
  readonly width: number;
  readonly height: number;
}

/** Image format of a screenshot. PNG is lossless, JPEG with a quality from 1 to 100 is smaller. */
export interface ShotOptions {
  readonly format?: 'png' | 'jpeg';
  readonly quality?: number;
}

/** One browser page that a service drives. */
export interface PageHandle {
  goto(url: string): Promise<void>;
  /** Waits for fonts and decoded images. */
  settle(): Promise<void>;
  screenshot(options?: ShotOptions): Promise<Uint8Array>;
  pdf(options: { screen: boolean; pages?: string }): Promise<Uint8Array>;
  evaluate<T>(expression: string): Promise<T>;
  close(): Promise<void>;
}

/** A running headless browser that hands out pages and must be closed. */
export interface BrowserSession {
  newPage(size: PageSize): Promise<PageHandle>;
  close(): Promise<void>;
}

/** Launches a browser. The adapter loads Playwright lazily and returns an error value when absent. */
export interface BrowserPort {
  launch(): Promise<Res<BrowserSession>>;
  probe(): Promise<{ playwright: boolean; chromium: boolean; detail: string }>;
}

/** Metadata and page options of a PDF export. */
export interface PdfOptions {
  readonly title: string;
  readonly lang: string;
  readonly author?: string | undefined;
  readonly keywords: readonly string[];
  readonly producer: string;
  /** Creation time in milliseconds, from the clock port. */
  readonly created: number;
  /** One entry per slide page. `level` nests an entry below the nearest earlier entry with a lower level. */
  readonly outline: readonly { title: string; page: number; level: number }[];
  readonly notes: readonly { page: number; text: string; label: string }[];
}

/** How a handout lays out slides and notes. */
export type HandoutLayout = 'slides-notes' | 'notes-only' | 'grid';

/** One slide of a handout with its notes. */
export interface HandoutSlide {
  readonly number: number;
  readonly title: string;
  /** Plain text of the speaker notes. */
  readonly notes: string;
  /** Screenshot of the slide. Absent for the layout `notes-only`. */
  readonly image?: { readonly bytes: Uint8Array; readonly format: 'png' | 'jpeg' } | undefined;
}

/** Everything the handout writer needs, already rendered. */
export interface HandoutInput {
  readonly title: string;
  readonly lang: string;
  readonly author?: string | undefined;
  readonly layout: HandoutLayout;
  /** Slides per page. Ignored by `notes-only`. */
  readonly perPage: number;
  readonly paper: 'a4' | 'letter';
  /** Text of the date in the header, or undefined for no date. */
  readonly date?: string | undefined;
  readonly created: number;
  readonly aspect: number;
  readonly slides: readonly HandoutSlide[];
  /** Texts with `{n}` and `{total}` placeholders, from the message catalog. */
  readonly labels: { readonly page: string; readonly noNotes: string; readonly notes: string };
}

/** The finished handout PDF and what had to be cut to fit it. */
export interface HandoutResult {
  readonly bytes: Uint8Array;
  readonly pages: number;
  /** Slides whose notes did not fit and were cut. */
  readonly truncated: number;
}

/** Edits PDF files: merging, metadata and handouts. `available` tells whether the engine is installed. */
export interface PdfPort {
  available(): Promise<boolean>;
  merge(parts: readonly Uint8Array[]): Promise<Res<Uint8Array>>;
  annotate(pdf: Uint8Array, options: PdfOptions): Promise<Res<Uint8Array>>;
  /** A printable handout PDF drawn from slide images and notes. */
  handout(input: HandoutInput): Promise<Res<HandoutResult>>;
}

/** Reads a file of a git revision, for `pnyx diff HEAD:deck.md deck.md`. */
export interface GitPort {
  show(ref: string, path: string): Promise<Res<string>>;
}

/** The browser lint of `@pnyx/lint`, loaded lazily by the adapter. */
export interface LintPort {
  run(input: {
    rendered: RenderOutput;
    assets: AssetMap;
    trust: 'strict' | 'custom';
  }): Promise<Res<LintReport>>;
}

/** Whether the standard streams are terminals, and how large the terminal is. */
export interface TerminalInfo {
  readonly stdinTTY: boolean;
  readonly stdoutTTY: boolean;
  readonly stderrTTY: boolean;
  /** Columns and rows of stdout, or the classic 80 by 24 when it is not a terminal. */
  readonly columns: number;
  readonly rows: number;
}

/** Facts about the machine and process, read through one port so services stay pure. */
export interface SystemPort {
  nodeVersion(): string;
  platform(): string;
  env(name: string): string | undefined;
  hasModule(name: string): Promise<boolean>;
  /** Whether the folder accepts new files. */
  writable(fs: FsPort): Promise<boolean>;
  pid(): number;
  /** Whether a process with this id runs. */
  alive(pid: number): boolean;
  /** Path of the running script, to tell how pnyx was installed. */
  scriptPath(): string;
  /** The home folder, or undefined when there is none. */
  home(): string | undefined;
  /** Whether stdin and stderr are a terminal, so a question can be asked. */
  interactive(): boolean;
  /** The terminal as the process sees it, for the banner and the wizard. */
  terminal(): TerminalInfo;
  /** All of stdin as text, for `-` arguments. Resolves with an empty string when stdin is a terminal or closed. */
  readStdin(): Promise<string>;
  /** Writes a new file at a path the person confirmed. Returns the reason when it did not. Never overwrites. */
  writeNew(path: string, text: string): Promise<string | undefined>;
}

/** Everything a service may need. A service picks the ports it uses from this list. */
export interface ServiceDeps {
  readonly fs: FsPort;
  readonly clock: ClockPort;
  readonly log: LogPort;
  readonly renderer: RendererPort;
  readonly browser: BrowserPort;
  readonly pdf: PdfPort;
  /** Mermaid diagrams, drawn at build time. Absent in tests: diagram slides then keep a placeholder. */
  readonly diagrams?: DiagramDrawPort | undefined;
  readonly lint: LintPort;
  readonly system: SystemPort;
  /** Presenter layouts shared across projects, confined to their own folder. Absent when there is no home. */
  readonly userLayouts?: FsPort | undefined;
  /** Templates shared across projects, confined to their own folder. Absent when there is no home. */
  readonly userTemplates?: FsPort | undefined;
  /** The template folders that ship with this installation (a template with theme, layouts and scripts), confined to them. Absent when the package carries none. */
  readonly packageTemplates?: FsPort | undefined;
  /** The home folder of the person, confined to it. Where agents keep their config and skills. Absent when there is no home. */
  readonly userHome?: FsPort | undefined;
  /** The skill files that ship with this installation, confined to the skill folder. Absent when the package carries none. */
  readonly skillSource?: FsPort | undefined;
  /** The per-user state folder (the first-run memory of the banner), confined to it. Absent when there is no home. */
  readonly userState?: FsPort | undefined;
  /** The file formats with their versions, for `migrate`. Absent: the built-in table. Tests pass an older one. */
  readonly formats?: readonly FormatDef[] | undefined;
  /** Absent: git refs in `diff` give an error value. */
  readonly git?: GitPort | undefined;
  /** The pnyx mark options for the pages this command renders. Absent: the default, mark on. */
  readonly marking?: MarkingPort | undefined;
  /** The hosts the owner accepts decks to load content from. Absent: none, so decks load nothing. */
  readonly accept?: AcceptPort | undefined;
  /** The owner's trust setting. Absent: none, so each deck builds at the level it declares. */
  readonly trust?: TrustPort | undefined;
}

/**
 * Reads what the owner accepted with `--accept-network`, `network.accept` or PNYX_ACCEPT_NETWORK:
 * presets (`youtube`, `vimeo`) and exact origins, as written. Only the owner sets them: never the
 * deck, an agent or MCP.
 */
export interface AcceptPort {
  resolve(): {
    readonly hosts: readonly string[];
    /** Where each host came from, such as "the flag --accept-network". */
    readonly sources: Readonly<Record<string, string>>;
    /** Entries of a project config file that were left out, with the file. */
    readonly ignored: readonly { readonly host: string; readonly file: string }[];
  };
}

/** The render options for the pnyx mark. */
export interface Marking {
  readonly options: Pick<RenderOptions, 'watermark'>;
  /** Whether the mark is drawn, for `doctor` and `--json`. */
  readonly watermark: boolean;
}

/** Decides whether exports carry the pnyx mark. */
export interface MarkingPort {
  resolve(): Marking;
}

export type * from './ports-layouts';
export type * from './ports-serve';
export type * from './ports-trust';
