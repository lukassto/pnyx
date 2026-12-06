// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** One open page of a rendered deck. */
export interface PageSession {
  /** Evaluates an expression source in the page and returns its JSON value. */
  evaluate<T>(source: string): Promise<T>;
  /** PNG of one slide section. With `hideText` the text is transparent, so only backgrounds show. */
  screenshot(slideId: string, options: { hideText: boolean }): Promise<Uint8Array>;
  /** Requests that failed or were blocked by the policy so far. */
  failures(): readonly string[];
  close(): Promise<void>;
}

/** How a page is opened. */
export interface OpenOptions {
  readonly viewport: { readonly width: number; readonly height: number };
  readonly reducedMotion: boolean;
  /** End every transition and animation at once, so measurements see the final state. */
  readonly freeze: boolean;
}

/** Opens file URLs in a browser. The default implementation uses Playwright. */
export interface BrowserPort {
  open(url: string, options: OpenOptions): Promise<PageSession>;
  close(): Promise<void>;
}

/** The slice of the file system the lint needs: a scratch folder for the rendered files. */
export interface FsPort {
  makeTempDir(): Promise<string>;
  write(dir: string, path: string, content: string | Uint8Array): Promise<void>;
  remove(dir: string): Promise<void>;
  /** A `file://` URL for a path inside the folder. */
  url(dir: string, path: string): string;
}

/** The browser or Playwright is not available. */
export class BrowserUnavailableError extends Error {
  override readonly name = 'BrowserUnavailableError';
}
