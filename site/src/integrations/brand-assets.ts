import type { AstroIntegration } from 'astro';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRAND_BACKGROUND, MANIFEST_FILE } from '../config/brand.ts';
import { copyBrand } from '../../scripts/copy-brand.mjs';
import { SITE } from '../config/site.ts';

/** Copies the final icons and the social preview from assets/logo into public/ and writes the manifest. */
export function brandAssets(): AstroIntegration {
  return {
    name: 'pnyx-brand-assets',
    hooks: {
      'astro:config:setup': ({ logger }) => {
        const siteDir = process.cwd();
        const target = join(siteDir, 'public');
        mkdirSync(target, { recursive: true });
        const copied = copyBrand();
        const icon = (file: string, size: number, purpose: string) => ({
          src: `${SITE.base}/${file}`,
          sizes: `${size}x${size}`,
          type: 'image/png',
          purpose,
        });
        const manifest = {
          name: SITE.name,
          short_name: SITE.name,
          description: SITE.description,
          start_url: `${SITE.base}/`,
          scope: `${SITE.base}/`,
          display: 'browser',
          background_color: BRAND_BACKGROUND,
          theme_color: BRAND_BACKGROUND,
          icons: [icon('icon-192.png', 192, 'any'), icon('icon-512.png', 512, 'any'), icon('maskable-512.png', 512, 'maskable')],
        };
        writeFileSync(join(target, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
        logger.info(`${copied} brand files copied from assets/logo`);
      },
    },
  };
}
