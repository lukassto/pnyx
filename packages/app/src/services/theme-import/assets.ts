// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../../config/defaults';
import { below, extname } from '../../paths';
import type { FsPort } from '../../ports';
import { UNSAFE_SVG } from '../extensions';
import { IMPORT_LIMITS as L } from './limits';
import type { ImageRef } from './html-scan';
import { compoundsOf } from './sheet';
import type { Sheet } from './sheet';
import type { Decl } from './css-parse';
import { importNote } from '../../messages/theme-import';
import type { Reporter } from './report';

/** A picture the page refers to, with the folder its reference is relative to. */
export interface Candidate {
  readonly ref: string;
  readonly base: string;
  readonly hint: string;
  readonly classes: readonly string[];
}

/** A file to write into the theme folder, with its path relative to it. */
export interface OutFile {
  readonly path: string;
  readonly bytes: Uint8Array;
}

const TYPES = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg']);
const SCHEME = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const ASCII = (bytes: Uint8Array, at: number, text: string): boolean =>
  Array.from({ length: text.length }, (_, i) => text.charCodeAt(i)).every(
    (code, i) => bytes[at + i] === code,
  );

/** Whether the first bytes are those of the format the extension names. */
function looksLike(ext: string, bytes: Uint8Array): boolean {
  if (ext === '.png') return bytes[0] === 0x89 && ASCII(bytes, 1, 'PNG');
  if (ext === '.jpg' || ext === '.jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8;
  if (ext === '.gif') return ASCII(bytes, 0, 'GIF8');
  if (ext === '.webp') return ASCII(bytes, 0, 'RIFF') && ASCII(bytes, 8, 'WEBP');
  const text = new TextDecoder().decode(bytes.subarray(0, L.maxSvgBytes));
  return (
    bytes.length <= L.maxSvgBytes &&
    /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)?<svg[\s>]/i.test(text) &&
    /viewBox\s*=/.test(text) &&
    !UNSAFE_SVG.test(text)
  );
}

/** Why a reference cannot be used, or the path inside the page's folder. */
export function resolveRef(
  base: string,
  ref: string,
  types: ReadonlySet<string> = TYPES,
): { path: string } | { why: 'whyRemote' | 'whyOutside' | 'whyType' } {
  const clean = ref.trim().replace(/[?#].*$/, '');
  if (SCHEME.test(clean)) return { why: 'whyRemote' };
  const decoded = safeDecode(clean);
  const slashes = decoded?.replaceAll('\\', '/');
  const path =
    slashes === undefined || slashes.includes('\0') || slashes.startsWith('/')
      ? undefined
      : below(base, slashes);
  if (path === undefined) return { why: 'whyOutside' };
  return types.has(extname(path).toLowerCase()) ? { path } : { why: 'whyType' };
}

function safeDecode(text: string): string | undefined {
  try {
    return decodeURIComponent(text);
  } catch {
    return undefined;
  }
}

/** A copied picture: where it went in the theme, and the candidate it came from. */
export interface Copied {
  readonly path: string;
  readonly candidate: Candidate;
}

/** Reads one candidate and returns the file to write, or the text of why it was left out. */
async function readCandidate(
  fs: Pick<FsPort, 'readBytes'>,
  c: Candidate,
  name: string,
): Promise<{ file: OutFile; copied: Copied } | { why: string }> {
  const resolved = resolveRef(c.base, c.ref);
  if ('why' in resolved) return { why: importNote(resolved.why) };
  const read = await fs.readBytes(resolved.path);
  if (!read.ok) return { why: importNote('whyMissing') };
  if (read.value.length > L.maxImageBytes)
    return { why: importNote('whyLarge', { max: L.maxImageBytes }) };
  const ext = extname(resolved.path).toLowerCase();
  if (!looksLike(ext, read.value)) return { why: importNote('whyUnsafe') };
  const path = `${APP_DEFAULTS.files.assetsDir}/${name}${ext === '.jpeg' ? '.jpg' : ext}`;
  return { file: { path, bytes: read.value }, copied: { path, candidate: c } };
}

/** Reads one candidate. A picture that cannot be used is reported and left out. */
export async function loadCandidate(
  fs: Pick<FsPort, 'readBytes'>,
  c: Candidate,
  name: string,
  report: Reporter,
  field: string,
): Promise<{ file: OutFile; copied: Copied } | undefined> {
  const result = await readCandidate(fs, c, name);
  if ('why' in result) {
    report.add('unmapped', field, 'imageSkipped', { src: c.ref.slice(0, 80), why: result.why });
    return undefined;
  }
  return result;
}

const LOGO = /logo|brand|wordmark/i;
const PICTURE = /hero|illustr|art|figure|decor|corner|bg|background|photo/i;

/** The logo and the picture of a page: images by their words, plus the stage's background image. */
export function chooseImages(
  images: readonly ImageRef[],
  base: string,
  stageUrl: { ref: string; base: string } | undefined,
): { logo?: Candidate; picture?: Candidate } {
  const as = (i: ImageRef): Candidate => ({ ref: i.src, base, hint: i.hint, classes: i.classes });
  const logo = images.find((i) => LOGO.test(i.hint));
  const rest = images.filter((i) => i !== logo);
  const other = rest.find((i) => PICTURE.test(i.hint)) ?? rest[0];
  const fromCss: Candidate | undefined =
    stageUrl === undefined
      ? undefined
      : { ref: stageUrl.ref, base: stageUrl.base, hint: '', classes: [] };
  const picture = fromCss ?? (other === undefined ? undefined : as(other));
  return {
    ...(logo === undefined ? {} : { logo: as(logo) }),
    ...(picture === undefined ? {} : { picture }),
  };
}

/** Where a picture sits and whether it covers the slide, from the declarations that style it. */
export function sideOf(decls: readonly Decl[]): {
  v: 'top' | 'bottom';
  h: 'left' | 'right';
  cover: boolean;
} {
  const text = decls
    .filter((d) => /^background(?:-position|-size)?$|^object-position$/.test(d.prop))
    .map((d) => d.value.toLowerCase())
    .join(' ');
  const has = (prop: string): boolean => decls.some((d) => d.prop === prop);
  return {
    h: has('right') || /\bright\b/.test(text) ? 'right' : 'left',
    v: has('bottom') || /\bbottom\b/.test(text) ? 'bottom' : 'top',
    cover: /\bcover\b/.test(text),
  };
}

/** The declarations of every rule that names one of the classes. */
export function declsOfClasses(sheet: Sheet, classes: readonly string[]): Decl[] {
  const names = classes.map((n) => `.${n.toLowerCase()}`);
  return sheet.rules
    .filter((r) => compoundsOf(r.selector).some((tokens) => tokens.some((t) => names.includes(t))))
    .flatMap((r) => r.decls);
}
