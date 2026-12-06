// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { CLI_DEFAULTS } from '../config/defaults';
import type { InitOutput, Res, ServiceDeps } from '@pnyx/app';
import { initService } from '@pnyx/app';
import type { WizardResult } from './types';

const W = CLI_DEFAULTS.wizard;

export interface ProjectOptions {
  readonly templatesDir: string;
  /** `--template`, which wins over the starter the builder choice implies. */
  readonly template?: string | undefined;
  readonly theme?: string | undefined;
  readonly eject: boolean;
  readonly force: boolean;
}

export interface CreatedProject extends InitOutput {
  /** Files written, relative to the new folder. */
  readonly names: readonly string[];
}

/** The starter: a saved template when chosen, else the short deck that builds. */
function templateFor(r: WizardResult, override: string | undefined): string {
  if (override !== undefined) return override;
  if (r.look.kind === 'template') return r.look.value;
  return W.starter;
}

/** Writes the project through the init service. */
export async function createProject(
  deps: ServiceDeps,
  r: WizardResult,
  o: ProjectOptions,
): Promise<Res<CreatedProject>> {
  const theme = o.theme ?? (r.look.kind === 'theme' ? r.look.value : undefined);
  const made = await initService(deps, {
    dir: r.dir,
    template: templateFor(r, o.template),
    theme,
    title: r.title === '' ? W.defaultTitle : r.title,
    eject: o.eject,
    force: o.force,
    templatesDir: o.templatesDir,
    lang: r.lang,
    brief: {
      request: r.request === '' ? undefined : r.request,
      look: r.look.kind === 'text' ? r.look.value : undefined,
    },
  });
  if (!made.ok) return made;
  const prefix = `${r.dir}/`;
  const names = made.value.files.map(({ path }) =>
    path.startsWith(prefix) ? path.slice(prefix.length) : path,
  );
  return ok({ ...made.value, names });
}
