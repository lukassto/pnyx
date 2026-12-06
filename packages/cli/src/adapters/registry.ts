// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import { APP_DEFAULTS, problem } from '@pnyx/app';
import type { RegistryPort, Res } from '@pnyx/app';

const U = APP_DEFAULTS.update;

type Fetch = (
  url: string,
  init: { headers: Record<string, string>; signal: AbortSignal },
) => Promise<Response>;

/**
 * One GET per question, only when the person ran `update`. No cookies, no identifier and no
 * client name in the request. The answer is size-capped.
 */
export function createRegistry(fetcher: Fetch = (url, init) => fetch(url, init)): RegistryPort {
  const get = async (url: string, accept: string): Promise<Res<string>> => {
    try {
      const res = await fetcher(url, {
        headers: { Accept: accept },
        signal: AbortSignal.timeout(U.timeoutMs),
      });
      if (!res.ok) return fail([problem('E_CLI_UPDATE_FAILED', { detail: `HTTP ${res.status}` })]);
      const text = await res.text();
      return text.length > U.maxBytes
        ? fail([problem('E_CLI_UPDATE_FAILED', { detail: 'the answer is too large' })])
        : ok(text);
    } catch (error) {
      return fail([
        problem('E_CLI_UPDATE_FAILED', {
          detail: error instanceof Error ? error.message : String(error),
        }),
      ]);
    }
  };
  return {
    async package(name) {
      const text = await get(
        `${U.registry}/${name.replace('/', '%2f')}`,
        'application/vnd.npm.install-v1+json',
      );
      if (!text.ok) return text;
      try {
        const body = JSON.parse(text.value) as { 'dist-tags'?: Record<string, string> };
        return ok({ tags: body['dist-tags'] ?? {} });
      } catch {
        return fail([problem('E_CLI_UPDATE_FAILED', { detail: 'the answer is not JSON' })]);
      }
    },
    text: (url) => get(url, 'text/plain'),
  };
}
