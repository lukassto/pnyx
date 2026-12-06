import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDeck, parsePnyxFile } from '@pnyx/core';
import type { ExtensionFiles, ThemePack } from '../../src/extend/types';

const root = fileURLToPath(new URL('../../../../examples/showcase/', import.meta.url));
// render has no YAML dependency; core reads `.pnyx` files, as the CLI does.
const payload = (text: string, kind: 'theme' | 'layout'): unknown => {
  const file = parsePnyxFile(text, kind);
  if (!file.ok) throw new Error(JSON.stringify(file.error));
  return file.value.payload;
};

const read = (...parts: string[]): string => readFileSync(join(root, ...parts), 'utf8');
const names = (dir: string, ext: string): string[] =>
  existsSync(join(root, dir))
    ? readdirSync(join(root, dir))
        .filter((f) => f.endsWith(ext))
        .map((f) => f.slice(0, f.length - ext.length))
    : [];

/** What the CLI will read from a deck folder: layouts, components, icons and custom.css. */
export function showcaseProject(): ExtensionFiles {
  return {
    layouts: names('layouts', '').map((name) => ({
      name,
      html: read('layouts', name, 'layout.html'),
      css: read('layouts', name, 'layout.css'),
      yaml: payload(read('layouts', name, 'layout.pnyx'), 'layout'),
    })),
    components: Object.fromEntries(
      names('components', '.html').map((n) => [n, read('components', `${n}.html`)]),
    ),
    icons: Object.fromEntries(names('icons', '.svg').map((n) => [n, read('icons', `${n}.svg`)])),
    css: read('custom.css'),
  };
}

export function showcasePack(): ThemePack {
  return {
    name: 'blueprint',
    theme: payload(read('themes', 'blueprint', 'theme.pnyx'), 'theme') as ThemePack['theme'],
    css: read('themes', 'blueprint', 'custom.css'),
  };
}

export function showcaseDeck() {
  const parsed = parseDeck(read('deck.md'));
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  return parsed.value;
}
