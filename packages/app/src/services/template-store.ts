// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Template } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { join } from '../paths';
import type { FsPort, ServiceDeps } from '../ports';
import { BUILTIN_TEMPLATES } from '../templates/builtin';
import { readDesign } from './design-file';
import { walk } from './fs-util';

type TemplateOrigin = 'project' | 'user' | 'builtin';

export interface TemplateSource {
  readonly template: Template;
  readonly deck: string;
  readonly origin: TemplateOrigin;
  /** Folder of the template in its store, empty for built-in templates. */
  readonly base: string;
  /** Extra files (theme, assets) relative to the template folder. */
  readonly files: readonly string[];
  read(file: string): Promise<Res<Uint8Array>>;
}

export interface Store {
  readonly origin: TemplateOrigin;
  readonly fs: FsPort;
  readonly base: string;
}

type StoreDeps = Pick<ServiceDeps, 'fs' | 'userTemplates' | 'packageTemplates'>;

/** The places a template can live, in the order they win: project, user, shipped with the package. */
export const storesOf = (deps: StoreDeps, templatesDir: string): Store[] => [
  { origin: 'project', fs: deps.fs, base: templatesDir },
  ...(deps.userTemplates === undefined
    ? []
    : [{ origin: 'user' as const, fs: deps.userTemplates, base: '' }]),
  ...(deps.packageTemplates === undefined
    ? []
    : [{ origin: 'builtin' as const, fs: deps.packageTemplates, base: '' }]),
];

export const hasManifest = (store: Store, dir: string): Promise<boolean> =>
  store.fs.exists(join(dir, APP_DEFAULTS.files.templateManifest));

async function loadFrom(store: Store, name: string): Promise<Res<TemplateSource>> {
  const dir = join(store.base, name);
  const checked = await readDesign(
    store.fs,
    join(dir, APP_DEFAULTS.files.templateManifest),
    'template',
  );
  if (!checked.ok) return checked;
  const deck = await store.fs.readText(join(dir, checked.value.deck));
  if (!deck.ok) return deck;
  const all = await walk(store.fs, dir);
  if (!all.ok) return all;
  const skip = new Set([APP_DEFAULTS.files.templateManifest, checked.value.deck]);
  return ok({
    template: checked.value,
    deck: deck.value,
    origin: store.origin,
    base: dir,
    files: all.value.filter((file) => !skip.has(file)),
    read: (file) => store.fs.readBytes(join(dir, file)),
  });
}

/** Project templates win over user templates, then come the template folders of the package and the built-in decks. */
export async function findTemplate(
  deps: StoreDeps,
  templatesDir: string,
  name: string,
): Promise<Res<TemplateSource>> {
  if (!APP_DEFAULTS.name.test(name)) return failWith('E_CLI_NAME_INVALID', { name });
  for (const store of storesOf(deps, templatesDir)) {
    if (!(await hasManifest(store, join(store.base, name)))) continue;
    return loadFrom(store, name);
  }
  const builtin = BUILTIN_TEMPLATES[name];
  if (builtin === undefined) return failWith('E_CLI_TEMPLATE_NOT_FOUND', { name });
  return ok({
    ...builtin,
    origin: 'builtin',
    base: '',
    files: [],
    read: () => Promise.resolve(failWith('E_FS_NOT_FOUND', { path: name })),
  });
}

export interface TemplateSummary {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly origin: TemplateOrigin;
  readonly variables: readonly string[];
}

/** Templates of the project and of the user, project ones first. */
export async function listTemplates(
  deps: StoreDeps,
  templatesDir: string,
): Promise<TemplateSummary[]> {
  const out = new Map<string, TemplateSummary>();
  const put = (t: Template, origin: TemplateOrigin) => {
    if (!out.has(t.name))
      out.set(t.name, {
        name: t.name,
        title: t.title,
        description: t.description ?? '',
        origin,
        variables: t.variables.map((v) => v.key),
      });
  };
  for (const store of storesOf(deps, templatesDir)) {
    const entries = await store.fs.list(store.base === '' ? '.' : store.base);
    if (!entries.ok) continue;
    for (const entry of entries.value.filter((e) => e.kind === 'dir')) {
      const loaded = await loadFrom(store, entry.name);
      if (loaded.ok) put(loaded.value.template, store.origin);
    }
  }
  for (const b of Object.values(BUILTIN_TEMPLATES)) put(b.template, 'builtin');
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}
