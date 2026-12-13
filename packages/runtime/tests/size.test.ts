import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  CHROME_CSS,
  DECK_RUNTIME_JS,
  EDIT_RUNTIME_JS,
  NOTES_RUNTIME_JS,
  SPEAKER_CSS,
  SYNC_RUNTIME_JS,
} from '../src/index';

// Budgets from docs/reference/runtime-contract.md, counted as size-limit does (1 KB = 1000 bytes). .size-limit.json enforces the same numbers.
const gz = (s: string): number => gzipSync(s, { level: 9 }).length;

describe('bundle contract', () => {
  it('stays inside the gzip budgets', () => {
    expect(gz(DECK_RUNTIME_JS)).toBeLessThanOrEqual(25.8 * 1000);
    expect(gz(NOTES_RUNTIME_JS)).toBeLessThanOrEqual(90 * 1000);
    expect(gz(EDIT_RUNTIME_JS)).toBeLessThanOrEqual(6 * 1000);
    expect(gz(SYNC_RUNTIME_JS)).toBeLessThanOrEqual(2.2 * 1000);
    expect(gz(CHROME_CSS)).toBeLessThanOrEqual(11.4 * 1000);
    expect(gz(SPEAKER_CSS)).toBeLessThanOrEqual(16 * 1000);
  });
  it('has no network access, no eval and cannot break out of an inline tag', () => {
    for (const js of [DECK_RUNTIME_JS, NOTES_RUNTIME_JS]) {
      expect(js).not.toMatch(
        /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts/,
      );
      expect(js).not.toMatch(/\beval\s*\(|new Function\s*\(|setTimeout\s*\(\s*["'`]/);
      expect(js).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
      expect(js).not.toMatch(/<\/script|<!--/i);
    }
    for (const css of [CHROME_CSS, SPEAKER_CSS])
      expect(css).not.toMatch(/@import|url\(\s*["']?https?:|<\/style/i);
  });
  it('keeps every write path out of the pages of a static build', () => {
    // Only the editing bundle, which the dev server serves, may talk to a server. The paths come from the server's answer.
    expect(EDIT_RUNTIME_JS).not.toMatch(
      /WebSocket|XMLHttpRequest|EventSource|sendBeacon|\beval\s*\(|new Function\s*\(/,
    );
    expect(EDIT_RUNTIME_JS).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
    for (const js of [DECK_RUNTIME_JS, NOTES_RUNTIME_JS, EDIT_RUNTIME_JS, CHROME_CSS, SPEAKER_CSS])
      expect(js).not.toContain('/__pnyx/edit');
    expect(NOTES_RUNTIME_JS).not.toContain('Authorization');
    expect(EDIT_RUNTIME_JS.startsWith('(function')).toBe(true);
  });
  it('keeps the server transport out of the static bundles', () => {
    expect(SYNC_RUNTIME_JS).toContain('EventSource');
    expect(SYNC_RUNTIME_JS).not.toMatch(/\beval\s*\(|new Function\s*\(|https?:\/\//);
    expect(SYNC_RUNTIME_JS.startsWith('(function')).toBe(true);
  });
  it('is a single IIFE that starts itself', () => {
    expect(DECK_RUNTIME_JS.startsWith('(function')).toBe(true);
    expect(NOTES_RUNTIME_JS.startsWith('(function')).toBe(true);
  });
});
