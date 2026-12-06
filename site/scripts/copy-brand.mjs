// Copies the final brand files from assets/logo into public/. The files are drawn by the brand
// tooling in assets/logo; the site only serves them. Public copies are git-ignored.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Files served from the site root, all taken from assets/logo. */
export const BRAND_FILES = [
  'favicon.svg',
  'favicon.ico',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'maskable-512.png',
  'social-preview.png',
];

export function copyBrand(root = join(siteDir, '..', 'assets', 'logo'), target = join(siteDir, 'public')) {
  mkdirSync(target, { recursive: true });
  const missing = BRAND_FILES.filter((file) => !existsSync(join(root, file)));
  if (missing.length > 0) throw new Error(`assets/logo is missing: ${missing.join(', ')}`);
  for (const file of BRAND_FILES) copyFileSync(join(root, file), join(target, file));
  return BRAND_FILES.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`copy-brand: ${copyBrand()} files from assets/logo`);
}
