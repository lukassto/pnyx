// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { compareVersions } from '../semver';
import { parse as parseYaml } from 'yaml';
import { APP_DEFAULTS } from '../../config/defaults';
import { FORMATS, versionOf } from '../formats';
import { readSession } from '../session-file';
import { bad, info, ok, warn } from './types';
import type { CheckDef, Ctx } from './types';

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---/;
const LIST = (names: readonly string[]): string =>
  names.slice(0, 6).join(', ') + (names.length > 6 ? ', ...' : '');

/** One check per format: older files are information, newer files fail. */
const formatCheck = (id: (typeof FORMATS)[number]['id']): CheckDef => {
  const def = FORMATS.find((f) => f.id === id) ?? FORMATS[0];
  if (def === undefined) throw new Error('no formats');
  return {
    id: `format.${id}`,
    group: 'project',
    summary: `${def.label} files carry a format version (${def.key}, current ${def.current}). Older ones are read in memory and can be upgraded with \`pnyx migrate\`. Newer ones are refused.`,
    results: 'ok, info, fail',
    run: async (c) => {
      const older: string[] = [];
      const newer: string[] = [];
      let count = 0;
      for (const f of c.files.filter((x) => x.format.id === id)) {
        const text = await c.deps.fs.readText(f.path);
        const v = text.ok ? versionOf(text.value, def) : undefined;
        if (v?.ok !== true) continue;
        count += 1;
        if (v.value < def.current) older.push(f.path);
        if (v.value > def.current) newer.push(f.path);
      }
      if (newer.length > 0)
        return bad(
          `newer than ${def.current}: ${LIST(newer)}`,
          'Update pnyx. This version refuses these files.',
        );
      if (older.length > 0) return info(`older: ${LIST(older)}. Run "pnyx migrate --check".`);
      return ok(count === 0 ? 'none' : `${count} current`);
    },
  };
};

async function frontmatters(c: Ctx): Promise<{ path: string; text: string; fm: string }[]> {
  const out: { path: string; text: string; fm: string }[] = [];
  for (const f of c.files.filter((x) => x.format.id === 'deck')) {
    const text = await c.deps.fs.readText(f.path);
    if (text.ok)
      out.push({ path: f.path, text: text.value, fm: FRONT.exec(text.value)?.[1] ?? '' });
  }
  return out;
}

export const PROJECT_CHECKS: readonly CheckDef[] = [
  ...(['deck', 'config', 'theme', 'template', 'layout', 'marks', 'file'] as const).map(formatCheck),
  {
    id: 'trust.decks',
    group: 'project',
    summary:
      'The trust level of every deck, and whether the project has custom scripts. Custom trust lets a deck run its own code.',
    results: 'ok, info, warn',
    run: async (c) => {
      const count: Record<string, number> = { strict: 0, extended: 0, custom: 0 };
      for (const d of await frontmatters(c)) {
        const level = (parseYaml(d.fm) as { trust?: string } | null)?.trust ?? 'strict';
        count[level] = (count[level] ?? 0) + 1;
      }
      const scripts =
        (await c.deps.fs.exists(APP_DEFAULTS.files.customScript)) ||
        (await c.deps.fs.exists(APP_DEFAULTS.files.scriptsDir));
      const text = Object.entries(count)
        .map(([k, v]) => `${k} ${v}`)
        .join(', ');
      if (scripts || (count.custom ?? 0) > 0)
        return warn(
          `${text}, custom scripts present`,
          'Check that every custom script was written by someone you trust.',
        );
      return c.files.some((f) => f.format.id === 'deck') ? info(text) : ok('no deck');
    },
  },
  {
    id: 'build.versions',
    group: 'project',
    summary:
      'The page that was built last was made by the renderer that is installed now. An older page keeps working, rebuild to get the new runtime.',
    results: 'ok, info',
    run: async (c) => {
      const page = await c.deps.fs.readText(`${c.output}/${APP_DEFAULTS.files.page}`);
      if (!page.ok) return ok('no build yet');
      const built = /<meta name="generator" content="[^"]*?(\d+\.\d+\.\d+[^"\s]*)"/.exec(
        page.value,
      )?.[1];
      return built === undefined || built === c.version
        ? ok(built ?? '')
        : info(`built with ${built}, installed ${c.version}. Run "pnyx build" to rebuild.`);
    },
  },
  {
    id: 'serve.session',
    group: 'project',
    summary: 'No leftover `.pnyx/session.pnyx` from a server that no longer runs.',
    results: 'ok, info, warn',
    run: async (c) => {
      const exists = await c.deps.fs.exists(APP_DEFAULTS.files.session);
      if (!exists) return ok();
      const live = await readSession(c.deps);
      return live.ok && live.value !== undefined
        ? info(`a server runs on port ${live.value.port}`)
        : warn(
            APP_DEFAULTS.files.session,
            `Delete ${APP_DEFAULTS.files.session}: the server it names has stopped.`,
          );
    },
  },
  {
    id: 'skill.version',
    group: 'agents',
    summary:
      'An installed pnyx skill declares a CLI range (a `pnyx-cli` range comment in SKILL.md) that includes this version.',
    results: 'ok, info, warn',
    run: async (c) => {
      for (const dir of APP_DEFAULTS.skillDirs) {
        const text = await c.deps.fs.readText(`${dir}/SKILL.md`);
        if (!text.ok) continue;
        const range = /<!--\s*pnyx-cli:\s*(.*?)\s*-->/.exec(text.value)?.[1];
        if (range === undefined) return info(`${dir}: no declared range`);
        const [lo, hi] = [/>=\s*([\d.]+)/.exec(range)?.[1], /<\s*([\d.]+)/.exec(range)?.[1]];
        const fits =
          (lo === undefined || compareVersions(c.version, lo) >= 0) &&
          (hi === undefined || compareVersions(c.version, hi) < 0);
        return fits
          ? ok(`${dir}: ${range}`)
          : warn(
              `${dir} wants ${range}, this is ${c.version}`,
              'Update the skill or pnyx so that they match.',
            );
      }
      return ok('no skill installed');
    },
  },
  {
    id: 'mcp.config',
    group: 'agents',
    summary:
      'MCP client configs in the project that name the pnyx server: is the package pinned, and does the pin match the installed version.',
    results: 'ok, info, warn',
    run: async (c) => {
      const lines: string[] = [];
      let drift = false;
      for (const [client, path] of APP_DEFAULTS.mcpConfigFiles) {
        const text = await c.deps.fs.readText(path);
        if (!text.ok || !text.value.includes('@pnyx/cli')) continue;
        const pin = /@pnyx\/cli@(\d+\.\d+\.\d+[^"'\s,\]]*)/.exec(text.value)?.[1];
        if (pin !== undefined && pin !== c.version) drift = true;
        lines.push(`${client} (${path}): ${pin === undefined ? 'not pinned' : `pinned ${pin}`}`);
      }
      if (lines.length === 0) return ok('none found');
      return drift
        ? warn(
            lines.join('; '),
            'Update the pin with "pnyx mcp config <client> --version <installed>".',
          )
        : info(lines.join('; '));
    },
  },
];
