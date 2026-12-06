// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';

type InstallMethod = 'npx' | 'local' | 'global' | 'plugin' | 'mcpb' | 'unknown';

type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun';

export interface Install {
  readonly method: InstallMethod;
  readonly manager: PackageManager;
}

const PKG = APP_DEFAULTS.update.package;

const norm = (path: string): string => path.replace(/\\/g, '/');

/** The lock file of a project says which package manager installed a local copy. */
function managerFrom(lockFiles: readonly string[]): PackageManager {
  if (lockFiles.includes('pnpm-lock.yaml')) return 'pnpm';
  if (lockFiles.includes('yarn.lock')) return 'yarn';
  if (lockFiles.includes('bun.lock') || lockFiles.includes('bun.lockb')) return 'bun';
  return 'npm';
}

/**
 * How this copy of pnyx got here, from the path of the running script. No network, no file
 * reads beyond the names of lock files. A wrong guess only changes the advice text.
 */
export function detectInstall(
  scriptPath: string,
  cwd: string,
  lockFiles: readonly string[],
): Install {
  const path = norm(scriptPath);
  const manager = managerFrom(lockFiles);
  const make = (method: InstallMethod): Install => ({ method, manager });
  // Order matters: npx, plugin and bundle paths also contain `node_modules`, so they are tested first.
  if (path.includes('/_npx/') || path.includes('/.npm/_npx/') || path.includes('/dlx-'))
    return make('npx');
  if (path.includes('/.claude/plugins/') || path.includes('/plugins/cache/')) return make('plugin');
  if (/\.mcpb|\/Claude Extensions\/|\/mcpb\//i.test(path)) return make('mcpb');
  const project = norm(cwd);
  if (path.startsWith(`${project}/`) && path.includes('/node_modules/')) return make('local');
  if (
    path.includes('/lib/node_modules/') ||
    path.includes('/pnpm/global/') ||
    path.includes('/.bun/install/global/')
  )
    return make('global');
  if (path.includes('/node_modules/')) return make('local');
  return make('unknown');
}

/** The exact commands that bring the installed copy to a version. Never run by pnyx. */
export function upgradeCommands(install: Install, version: string): readonly string[] {
  const spec = `${PKG}@${version}`;
  switch (install.method) {
    case 'npx':
      return [
        `npx -y ${spec} <command>`,
        'Pin the version in the MCP client config (`pnyx mcp config <client> --version <v>`).',
      ];
    case 'local': {
      const add = {
        pnpm: 'pnpm add -D',
        npm: 'npm install -D',
        yarn: 'yarn add -D',
        bun: 'bun add -d',
      }[install.manager];
      return [`${add} ${spec}`];
    }
    case 'global':
      return [`npm install -g ${spec}`];
    case 'plugin':
      return [
        'claude plugin update pnyx',
        `Then check the plugin supports ${spec} with \`pnyx doctor\`.`,
      ];
    case 'mcpb':
      return [
        `Download the bundle for ${version} from ${APP_DEFAULTS.update.releases} and open it.`,
      ];
    default:
      return [
        `npm install -D ${spec}`,
        'Use the package manager of your project, or npx -y for one run.',
      ];
  }
}
