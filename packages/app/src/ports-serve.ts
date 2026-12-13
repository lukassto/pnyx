// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Res } from './errors';
import type { LayoutHandlers } from './ports-layouts';
import type { ServiceDeps } from './ports';

/** A reply of an editing endpoint: an HTTP status and a JSON body. */
export interface EditReply {
  readonly status: number;
  readonly body: unknown;
}

/**
 * What the dev server needs to let the presenter page edit the deck, in the shapes of
 * docs/reference/runtime-contract.md. The server checks the token, the origin, the size and the
 * JSON syntax. Everything about the deck lives behind this port.
 */
export interface EditHandlers {
  /** Reads one field, for example the notes of a slide: `{ text, baseHash }`. */
  read(query: unknown): Promise<EditReply>;
  /** Changes notes or text, or adds a slide: `{ baseHash }`. */
  write(body: unknown): Promise<EditReply>;
  /** Saves the marks file next to the deck. */
  marks(body: unknown): Promise<EditReply>;
}

/** Browser scripts the server hands to the pages it serves. They come from the runtime package. */
interface ServedScripts {
  /** The server transport for presenter sync. */
  readonly sync: string;
  /** The editing bundle of the speaker page, dev server only. */
  readonly edit: string;
}

/** What the dev server needs to start: the folder, the port and who may connect. */
export interface ServeOptions {
  /** Folder to serve, absolute. */
  readonly dir: string;
  readonly port: number;
  readonly lan: boolean;
  /** Host names of this machine accepted in the Host header when `lan` is on. */
  readonly lanHosts: readonly string[];
  /** Serve the live reload script and the reload stream. */
  readonly live: boolean;
  readonly scripts: ServedScripts;
  /** Editing endpoints. Only the dev server passes them. */
  readonly edit?: EditHandlers;
  /** The presenter layout files endpoint. Only the dev server passes it. */
  readonly layouts?: LayoutHandlers;
}

/** A message that the server pushes to every open page. */
export interface BroadcastEvent {
  readonly name: 'reload' | 'toast';
  readonly payload: { readonly text: string; readonly bad?: boolean };
}

/** A started server: where it listens, its access token and a way to reach the open pages. */
export interface RunningServer {
  readonly port: number;
  readonly token: string;
  broadcast(event: BroadcastEvent): void;
  close(): Promise<void>;
}

/** Starts the dev server. Fails with a coded problem when the port is taken. */
export interface ServerPort {
  start(options: ServeOptions): Promise<Res<RunningServer>>;
}

/** Watches a folder tree for changes. */
export interface WatchPort {
  /** Calls `onChange` once per burst of changes below `root`. Returns the stop function. */
  watch(root: string, ignore: readonly string[], onChange: () => void): () => void;
}

/** Reads the machine network, kept apart so tests need no real interface. */
export interface NetworkPort {
  /** IPv4 addresses of this machine, for the `--lan` URLs. */
  lanAddresses(): readonly string[];
}

/** Ports for the long-running commands. */
export interface ServeDeps extends ServiceDeps {
  readonly server: ServerPort;
  readonly watcher: WatchPort;
  readonly network: NetworkPort;
  readonly mcp: McpPort;
  readonly terminal: TerminalPort;
  readonly agents: AgentsPort;
  readonly registry: RegistryPort;
  /** Opens a URL in the default browser. Absent: `dev --open` reports it cannot. */
  readonly opener?: OpenerPort | undefined;
  /** Finds and starts the browsers of `pnyx present`. Absent: `present` reports it cannot. */
  readonly windows?: WindowLauncherPort | undefined;
}

/** A browser process that `pnyx present` started and that owns the deck window. */
export interface BrowserProcess {
  /** Resolves with the exit code, or null when a signal ended the process. Never rejects. */
  readonly exited: Promise<number | null>;
  /** Asks the process to end and kills it after `graceMs`. Resolves when it is gone. */
  stop(graceMs: number): Promise<void>;
}

/**
 * What `pnyx present` needs from the machine: which browsers are installed, a private profile
 * folder and a way to start a browser from an argument list. Nothing here goes through a shell.
 */
export interface WindowLauncherPort {
  /** The operating system, as `process.platform` names it. */
  readonly platform: string;
  /** A variable of the environment, for the install folders on Windows. */
  env(name: string): string | undefined;
  /** The home folder, or undefined when there is none. */
  home(): string | undefined;
  /**
   * The first candidate that exists, as an absolute path. A candidate without a folder part is
   * looked up on PATH. Nothing is run to find out.
   */
  find(candidates: readonly string[]): string | undefined;
  /** Creates an empty folder under the temp folder that only this user can read, and returns it. */
  createProfile(prefix: string): Promise<Res<string>>;
  /** Removes a folder made by `createProfile`. A folder that is gone is not an error. */
  removeProfile(dir: string): Promise<void>;
  /**
   * Starts a program with an argument list and reports whether it started. `outlive` lets the
   * program keep running after this process ends, for a browser that is not ours to stop.
   */
  start(
    file: string,
    args: readonly string[],
    options: { readonly outlive: boolean },
  ): Promise<Res<BrowserProcess>>;
}

/** The operating system's way to open a URL: `open` on macOS, `xdg-open` on Linux, `start` on Windows. */
export interface OpenerPort {
  open(url: string): Promise<Res<void>>;
}

/** Starts the MCP server of `@pnyx/mcp`, which the CLI loads only for `pnyx mcp`. */
export interface McpPort {
  start(): Promise<Res<void>>;
}

/** Asks the person at the terminal. Without a terminal every question is answered with no. */
export interface TerminalPort {
  /** `defaultYes` makes an empty answer yes and shows [Y/n]. Without it an empty answer is no. */
  confirm(question: string, defaultYes?: boolean): Promise<boolean>;
}

/** What a command run by `AgentsPort.run` left behind. */
export interface RunResult {
  /** Exit code, or null when the command did not start or was stopped. */
  readonly code: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly timedOut: boolean;
  /** True when the program is a Windows batch shim that pnyx does not start. `stderr` then holds the line to run by hand. */
  readonly shim?: true;
}

/** One running MCP server, spoken to as newline-delimited JSON-RPC over stdio. */
export interface ServerSession {
  /** Sends a request and resolves with the reply that has the same id, or undefined on timeout or exit. */
  request(message: Readonly<Record<string, unknown>>, timeoutMs: number): Promise<unknown>;
  notify(message: Readonly<Record<string, unknown>>): void;
  close(): void;
}

/** What `pnyx init` and the doctor need from the machine: other programs, started by argv, never by a shell. */
export interface AgentsPort {
  /** Whether an executable of this name is on PATH. Nothing is run to find out. */
  has(bin: string): boolean;
  /** Runs a command with a time limit and without a terminal on stdin. */
  run(argv: readonly string[], timeoutMs: number): Promise<RunResult>;
  /**
   * Starts an MCP server as a child process: the command given, or without one this package's own
   * server. Undefined when it cannot be started.
   */
  startServer(command?: readonly string[]): Promise<ServerSession | undefined>;
}

/** The npm registry, asked only by `update`. */
export interface RegistryPort {
  package(name: string): Promise<Res<{ readonly tags: Readonly<Record<string, string>> }>>;
  /** A text file by URL, for the changelog. */
  text(url: string): Promise<Res<string>>;
}
