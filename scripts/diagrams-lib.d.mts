// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
export const MAX_NODES: number;
export const MAX_CHARS: number;
export interface MermaidBlock {
  source: string;
  line: number;
  endLine: number;
  after: string;
}
export function extractMermaid(markdown: string): MermaidBlock[];
export function countNodes(source: string): number;
export function blockProblems(block: { source: string; after: string }): string[];
export function plainLabel(text: string): string;
