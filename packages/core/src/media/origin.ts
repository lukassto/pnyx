// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_HOSTS } from '../config/generated';
import { hasHiddenChars } from '../text/chars';

/** An address split into the parts that decide who it is: scheme, host and port. */
export interface ParsedOrigin {
  readonly scheme: 'https' | 'http';
  readonly host: string;
  readonly port: number | undefined;
  /** Everything after the host: path, query and fragment. */
  readonly rest: string;
  /** The origin as the browser writes it: lower case, no default port, no path. */
  readonly origin: string;
  /** True for http on this computer. */
  readonly loopback: boolean;
  /** True for https on a registered-looking name with a dot: something an audience can reach. */
  readonly public: boolean;
}

const LOOPBACK = [ENV_HOSTS.name, ENV_HOSTS.loopback, `[${ENV_HOSTS.loopbackV6}]`];
// No user name, no wildcard, no unicode, no empty label: letters, digits, hyphens and dots only.
const ADDRESS =
  /^(https?):\/\/(\[[0-9a-f:]+\]|[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?)(?::([0-9]{1,5}))?([/?#][^\s<>"'\\]*)?$/i;
const DEFAULT_PORT = { https: 443, http: 80 } as const;

interface Parts {
  readonly scheme: 'https' | 'http';
  readonly host: string;
  readonly port: number | undefined;
  readonly rest: string;
}

/** The scheme, host, port and rest of an address that has the right shape, or undefined. */
function split(value: string): Parts | undefined {
  const match = ADDRESS.exec(value);
  const scheme = match?.[1]?.toLowerCase();
  const host = match?.[2]?.toLowerCase();
  if ((scheme !== 'https' && scheme !== 'http') || host === undefined) return undefined;
  const port = match?.[3] === undefined ? undefined : Number(match[3]);
  if (port !== undefined && (port < 1 || port > 65_535)) return undefined;
  return { scheme, host, port, rest: match?.[4] ?? '' };
}

const LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
// A last label of digits or 0x... makes a browser read the host as a number, as in 2130706433 or 0x7f.1.
const NUMERIC_LABEL = /^(?:0x[0-9a-f]*|[0-9]+)$/;

/** A name made of proper labels that no browser reads as an IPv4 number. */
function isName(host: string): boolean {
  const labels = host.split('.');
  return labels.every((label) => LABEL.test(label)) && !NUMERIC_LABEL.test(labels.at(-1) ?? '');
}

/** https for a proper name, http for the three names of this computer, never another IP literal. */
function hostAllowed({ scheme, host }: Parts): boolean {
  if (scheme === 'http') return LOOPBACK.includes(host);
  return isName(host);
}

/**
 * Splits an address into scheme, host and port, or gives undefined. The check is textual and
 * strict on purpose: https for any host, http only for the three names of this computer, never a
 * user name, never a host with a trailing dot or a look-alike spelling.
 */
export function parseOrigin(value: string, maxLength: number): ParsedOrigin | undefined {
  if (value === '' || value.length > maxLength || hasHiddenChars(value) || value.includes('\t'))
    return undefined;
  const parts = split(value);
  if (parts === undefined || !hostAllowed(parts)) return undefined;
  const { scheme, host, port, rest } = parts;
  const shown = port === undefined || port === DEFAULT_PORT[scheme] ? '' : `:${String(port)}`;
  return {
    scheme,
    host,
    port,
    rest,
    origin: `${scheme}://${host}${shown}`,
    loopback: scheme === 'http',
    public: scheme === 'https' && host.includes('.') && !LOOPBACK.includes(host),
  };
}
