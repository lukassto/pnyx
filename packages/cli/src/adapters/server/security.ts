// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { APP_DEFAULTS } from '@pnyx/app';

export interface Policy {
  /** Port the server listens on, known after `listen`. */
  readonly port: () => number;
  /** Extra host names accepted with `--lan`, for example the LAN addresses of this machine. */
  readonly extraHosts: readonly string[];
}

export const newToken = (): string =>
  randomBytes(APP_DEFAULTS.server.tokenBytes).toString('base64url');

/** Compares tokens in constant time. Both sides are hashed first, so lengths do not leak. */
export function tokensEqual(given: string | undefined, expected: string): boolean {
  if (given === undefined) return false;
  const a = createHash('sha256').update(given).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

/** Host names this server answers to. Anything else is a DNS rebinding attempt or a misconfiguration. */
function allowedHosts(policy: Policy): ReadonlySet<string> {
  const port = policy.port();
  const names = [
    ...APP_DEFAULTS.server.allowedHostNames,
    ...policy.extraHosts.map((h) => (h.includes(':') ? `[${h}]` : h)),
  ];
  return new Set(names.map((h) => `${h}:${port}`.toLowerCase()));
}

export const hostAllowed = (host: string | undefined, policy: Policy): boolean =>
  host !== undefined && allowedHosts(policy).has(host.toLowerCase());

/** A browser request with an Origin must come from a page this server served. No Origin means no browser page. */
export function originAllowed(origin: string | undefined, policy: Policy): boolean {
  if (origin === undefined) return true;
  return [...allowedHosts(policy)].some((h) => origin.toLowerCase() === `http://${h}`);
}

export function bearer(req: IncomingMessage): string | undefined {
  const header = req.headers.authorization;
  const match = header === undefined ? null : /^Bearer\s+(\S+)$/i.exec(header);
  return match?.[1];
}

export const isLoopback = (address: string | undefined): boolean =>
  address !== undefined && (APP_DEFAULTS.server.loopback as readonly string[]).includes(address);

/** Headers on every response. There is deliberately no CORS header. */
export const BASE_HEADERS: Readonly<Record<string, string>> = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};
