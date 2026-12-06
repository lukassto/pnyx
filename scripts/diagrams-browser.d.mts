// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
export function locate(specifier: string): string | undefined;
export interface MermaidSession {
  mermaidVersion: string;
  parse(source: string): Promise<string | undefined>;
  draw(
    source: string,
    config: Record<string, unknown>,
    id: string,
    fonts?: { css: string; families: string[] },
  ): Promise<{ svg?: string; width?: number; height?: number; error?: string }>;
  close(): Promise<void>;
}
export function openMermaid(): Promise<MermaidSession | { skip: string }>;
