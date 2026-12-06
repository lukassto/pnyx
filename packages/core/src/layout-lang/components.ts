// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const TAG =
  /<pnx-component\s+name="([a-z][a-z0-9-]{0,31})"([^<>]*?)\s*(?:\/>|>\s*<\/pnx-component>)/g;
const PROP = /([a-z]\w*)="(\{\{\s*[\w.@]+\s*\}\}|[^"{}<>]{0,200})"/g;

/**
 * Turns `<pnx-component name="card" title="Hi" />` into the partial call `{{> card title="Hi"}}`.
 * Props are plain strings or a `{{field}}` binding. Use it before parsing a layout or an HTML block that uses components.
 */
export function expandComponentTags(source: string): string {
  return source.replace(TAG, (_whole, name: string, rest: string) => {
    const props = [...rest.matchAll(PROP)].map((m) => {
      const value = m[2] ?? '';
      return `${m[1] ?? ''}=${value.startsWith('{{') ? value.slice(2, -2).trim() : `"${value}"`}`;
    });
    return `{{> ${[name, ...props].join(' ')}}}`;
  });
}
