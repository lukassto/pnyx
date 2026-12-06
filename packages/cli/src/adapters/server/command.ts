// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IncomingMessage } from 'node:http';
import { APP_DEFAULTS } from '@pnyx/app';

export async function readBody(req: IncomingMessage): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > APP_DEFAULTS.server.maxBodyBytes) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** A command the presenter or the phone sends: a JSON object with a short name. */
export function validCommand(text: string): string | undefined {
  try {
    const value = JSON.parse(text) as unknown;
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
    const name = (value as Record<string, unknown>).cmd ?? (value as Record<string, unknown>).k;
    return typeof name === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(name)
      ? JSON.stringify(value)
      : undefined;
  } catch {
    return undefined;
  }
}
