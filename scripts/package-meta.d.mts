// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
export const REPO: string;
export const AUTHOR: string;
export const FUNDING: string;
export function expectedMeta(dir: string): {
  repository: { type: string; url: string; directory: string };
  homepage: string;
  bugs: { url: string };
  author: string;
  funding: string;
};
export function metaProblems(json: Record<string, unknown>, dir: string): string[];
