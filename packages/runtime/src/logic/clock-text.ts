// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const two = (n: number): string => String(n).padStart(2, '0');

/** The local time of day (HH:MM) of a timestamp in milliseconds. */
export function clockText(ms: number): string {
  const d = new Date(ms);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}
