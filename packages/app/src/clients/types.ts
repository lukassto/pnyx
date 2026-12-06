// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The server every client config starts: a stdio process started with npx. */
export interface ServerSpec {
  readonly name: string;
  readonly command: string;
  readonly args: readonly string[];
  readonly env?: Readonly<Record<string, string>>;
}

type SnippetKind = 'json' | 'toml' | 'yaml' | 'shell' | 'url' | 'markdown';

export interface Snippet {
  readonly label: string;
  readonly kind: SnippetKind;
  /** Where the snippet goes, with the paths of the platforms that differ. */
  readonly where: string;
  readonly text: string;
}

/** How sure the table is: `yes` read on an official page, `partial` read in part, `no` inferred. */
type Verified = 'yes' | 'partial' | 'no';

export interface ClientInfo {
  readonly id: string;
  readonly label: string;
  readonly verified: Verified;
  /** Official page the shape was taken from, and the date it was read. */
  readonly source: string;
  readonly checked: string;
  /** What is unverified or differs between versions. */
  readonly caveat: string;
  /** Folders the client loads agent skills from. Empty when it has none. */
  readonly skills: readonly string[];
  /** Instruction file the client reads in a project. */
  readonly instructions: string;
}

export interface ClientConfig extends ClientInfo {
  readonly snippets: readonly Snippet[];
}

export type Generator = (spec: ServerSpec) => readonly Snippet[];
