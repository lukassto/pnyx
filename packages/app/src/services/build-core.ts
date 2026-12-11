// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, isFreeMode, ok, trustOf, warningIssue } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { diagramRequests } from '@pnyx/render';
import type { AssetMap, DiagramPort, RenderInput, RenderOptions, RenderOutput } from '@pnyx/render';
import { asProblems, dedupeProblems, hasProblemErrors } from '../errors';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import type { Marking, ServiceDeps } from '../ports';
import { loadAssets, loadDeck, referencedPaths, themeFiles } from './deck';
import type { FileEntry } from './fs-util';
import type { LoadedDeck } from './deck';
import { loadExtensionFiles } from './project-files';
import { loadTheme } from './theme-load';

export interface BuildRequest {
  readonly deck: string | undefined;
  readonly output: string;
  readonly theme?: string | undefined;
  readonly singleFile: boolean;
  readonly liveReload?: boolean;
  readonly print?: boolean;
  /** False renders in memory only, for checks that must leave the project untouched. */
  readonly write?: boolean;
  /** Overrides the stage shape of the deck and the theme, from `--aspect`. */
  readonly aspect?: RenderOptions['aspect'] | undefined;
  /** The window size a `fill` deck exports at, from `--size`. */
  readonly size?: RenderOptions['size'] | undefined;
  /** Text and layout size on the fill stage, from `--scale` or the config. */
  readonly typeScale?: number | undefined;
}

export interface BuiltDeck {
  readonly loaded: LoadedDeck;
  readonly deck: Deck;
  readonly output: string;
  readonly files: readonly FileEntry[];
  readonly warnings: readonly Problem[];
  readonly assets: readonly string[];
  /** What the renderer returned and the files it was given, for the browser lint. */
  readonly rendered: RenderOutput;
  readonly assetBytes: AssetMap;
  readonly trust: 'strict' | 'extended' | 'custom';
  /** Whether the owner's setting is above `strict`: fit and density findings are then warnings. */
  readonly free: boolean;
  readonly watermark: boolean;
  /** What the deck needs from the network and what was accepted, as origins. */
  readonly network: RenderOutput['network'];
}

type CoreDeps = Pick<
  ServiceDeps,
  'fs' | 'renderer' | 'clock' | 'marking' | 'diagrams' | 'accept' | 'trust'
>;

const DEFAULT_MARKING: Marking = { options: {}, watermark: true };

/** One warning for every entry of a project config file that was left out. */
const ignoredEntries = (deps: CoreDeps): readonly Problem[] =>
  asProblems(
    accepted(deps).ignored.map(({ host, file }) =>
      warningIssue('E_TRUST_NET_CONFIG_IGNORED', { host, file }, { path: 'network.accept' }),
    ),
  );

/** The notice of free mode, and a warning for a project config level that was left out. */
function trustNotices(deps: CoreDeps, level: string): readonly Problem[] {
  const resolved = deps.trust?.resolve();
  if (resolved === undefined) return [];
  const ignored = resolved.ignored.map((entry) =>
    warningIssue('E_TRUST_CONFIG_IGNORED', entry, { path: 'trust.default' }),
  );
  const owner = resolved.owner;
  const notice = isFreeMode(owner)
    ? [warningIssue('E_TRUST_FREE_MODE', { level, source: owner?.source ?? '' }, { path: 'trust' })]
    : [];
  return asProblems([...ignored, ...notice]);
}

const NO_ACCEPT = { hosts: [], sources: {}, ignored: [] } as const;

/** What the owner accepted, or nothing when the command has no accept port. */
const accepted = (deps: CoreDeps): ReturnType<NonNullable<CoreDeps['accept']>['resolve']> =>
  deps.accept?.resolve() ?? NO_ACCEPT;

const renderOptions = (
  request: BuildRequest,
  marking: Marking,
  accept: ReturnType<typeof accepted>,
): RenderOptions => ({
  ...marking.options,
  ...(accept.hosts.length > 0
    ? { network: { accept: accept.hosts, sources: accept.sources } }
    : {}),
  singleFile: request.singleFile,
  ...(request.liveReload === true ? { liveReload: true } : {}),
  ...(request.print === true ? { print: true } : {}),
  ...(request.aspect === undefined ? {} : { aspect: request.aspect }),
  ...(request.size === undefined ? {} : { size: request.size }),
  ...(request.typeScale === undefined ? {} : { typeScale: request.typeScale }),
});

/** Draws the diagrams first, in a browser, because rendering itself stays synchronous and pure. */
async function drawDiagrams(deps: CoreDeps, input: RenderInput): Promise<Res<RenderInput>> {
  const requests = diagramRequests(input.deck, input.theme, input.options ?? {});
  if (requests.length === 0 || deps.diagrams === undefined) return ok(input);
  const drawn = await deps.diagrams.draw(requests);
  if (!drawn.ok) return fail(drawn.error);
  const diagrams: DiagramPort = (request) => drawn.value.get(request.slide);
  return ok({ ...input, diagrams });
}

/** Writes one output file, or only counts it when the request renders in memory. */
const put = (
  deps: CoreDeps,
  request: BuildRequest,
  path: string,
  bytes: Uint8Array,
): Promise<Res<void>> =>
  request.write === false
    ? Promise.resolve(ok(undefined))
    : deps.fs.writeBytes(join(request.output, path), bytes);

async function writeOutputs(
  deps: CoreDeps,
  request: BuildRequest,
  rendered: RenderOutput,
  assetBytes: AssetMap,
): Promise<Res<FileEntry[]>> {
  const written: FileEntry[] = [];
  for (const file of rendered.files) {
    const bytes =
      typeof file.content === 'string' ? new TextEncoder().encode(file.content) : file.content;
    const result = await put(deps, request, file.path, bytes);
    if (!result.ok) return result;
    written.push({ path: file.path, bytes: bytes.length });
  }
  // Images stay where the deck refers to them, so the page keeps working from the output folder.
  if (request.singleFile) return ok(written);
  for (const [path, bytes] of Object.entries(assetBytes)) {
    const result = await put(deps, request, path, bytes);
    if (!result.ok) return result;
    written.push({ path, bytes: bytes.length });
  }
  return ok(written);
}

type LoadedTheme = Extract<Awaited<ReturnType<typeof loadTheme>>, { ok: true }>['value'];

/** The files a deck refers to, plus the logo and layers of the theme pack when the pack ships them. */
async function deckAssets(
  deps: CoreDeps,
  { deck, dir }: LoadedDeck,
  theme: LoadedTheme,
): Promise<Res<{ paths: string[]; assetBytes: AssetMap }>> {
  // A file that the theme pack ships is part of the pack, any other is a file of the deck.
  const named = themeFiles(theme.theme.theme);
  const packed: Record<string, Uint8Array> = {};
  for (const path of named) {
    const bytes = theme.pack?.assets?.[path];
    if (bytes !== undefined) packed[path] = bytes;
  }
  const paths = referencedPaths(
    deck,
    named.filter((path) => packed[path] === undefined),
  );
  const assets = await loadAssets(deps.fs, dir, paths, deck);
  if (!assets.ok) return assets;
  return ok({ paths, assetBytes: { ...packed, ...assets.value } });
}

/** Loads, renders and writes a deck. No lint gate: callers add it where it belongs. */
export async function buildCore(deps: CoreDeps, request: BuildRequest): Promise<Res<BuiltDeck>> {
  const owner = deps.trust?.resolve().owner;
  const loaded = await loadDeck(deps, request.deck, undefined, owner);
  if (!loaded.ok) return loaded;
  const { deck, dir } = loaded.value;
  const theme = await loadTheme(deps, {
    override: request.theme,
    fromDeck: deck.meta.theme,
    dir,
  });
  if (!theme.ok) return theme;
  const project = await loadExtensionFiles(deps.fs, dir, { scripts: true });
  const unreadable = [...project.problems, ...theme.value.problems];
  // A theme or extension file that cannot be read would render a quietly wrong deck, so stop before drawing.
  if (hasProblemErrors(unreadable)) return fail(unreadable);
  const pack = theme.value.pack;
  const files = await deckAssets(deps, loaded.value, theme.value);
  if (!files.ok) return files;
  const { paths, assetBytes } = files.value;
  const marking = deps.marking?.resolve() ?? DEFAULT_MARKING;
  const options = renderOptions(request, marking, accepted(deps));
  const highlight = await deps.renderer.highlight();
  const base: Omit<RenderInput, 'deck' | 'theme' | 'pack'> = {
    options,
    assets: assetBytes,
    project: project.files,
    ...(highlight === undefined ? {} : { highlight }),
  };
  const input: Res<RenderInput> =
    pack === undefined
      ? ok({ ...base, deck, theme: theme.value.theme })
      : deps.renderer.applyTheme(deck, pack, base);
  if (!input.ok) return input;
  const drawn = await drawDiagrams(deps, input.value);
  if (!drawn.ok) return drawn;
  const rendered = deps.renderer.render(drawn.value);
  if (!rendered.ok) return fail(rendered.error);
  const warnings = dedupeProblems([
    ...loaded.value.warnings,
    ...unreadable,
    ...asProblems(theme.value.theme.warnings),
    ...asProblems(rendered.value.warnings),
    ...ignoredEntries(deps),
    ...trustNotices(deps, trustOf(deck)),
  ]);
  // Every error is raised before the first write, so a failed build leaves no half output.
  if (hasProblemErrors(warnings)) return fail(warnings);
  const written = await writeOutputs(deps, request, rendered.value, assetBytes);
  if (!written.ok) return written;
  return ok({
    loaded: loaded.value,
    deck,
    output: request.output,
    files: written.value,
    warnings,
    assets: paths,
    rendered: rendered.value,
    assetBytes,
    trust: trustOf(deck),
    free: isFreeMode(owner),
    watermark: marking.watermark,
    network: rendered.value.network,
  });
}
