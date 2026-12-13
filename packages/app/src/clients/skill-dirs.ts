// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLIENT_META } from './meta';

export type SkillScope = 'user' | 'project';

const HOME = '~/';

/**
 * The first skill folder a client documents for a scope, without a trailing slash: relative to the
 * home folder for `user`, relative to the project for `project`. Undefined when the client has no
 * skill folder for that scope.
 */
export function skillDir(clientId: string, scope: SkillScope): string | undefined {
  const meta = CLIENT_META.find((m) => m.id === clientId);
  const folder = meta?.skills.find((s) => s.startsWith(HOME) === (scope === 'user'));
  return folder === undefined ? undefined : folder.replace(HOME, '').replace(/\/$/, '');
}

/** The ids of the clients that have any skill folder. */
export const skillClients = (): string[] =>
  CLIENT_META.filter((m) => m.skills.length > 0).map((m) => m.id);
