// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
export const MARKER: string;
export function previousTag(tags: string[], current: string): string;
export function compareBase(tags: string[], current: string, anchor?: string): string;
export function renderFooter(input: {
  template: string;
  version: string;
  tag: string;
  previousTag: string;
  repo: string;
  packages: string[];
}): string;
export function appendFooter(notes: string, footer: string): string;
export function publishedPackages(dir: string): string[];
