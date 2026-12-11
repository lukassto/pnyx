// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { AGENT_CATALOG } from './catalog-agents';
import { EXPORT_CATALOG } from './catalog-export';

export interface MessageEntry {
  readonly message: string;
  readonly fix?: string;
}

/** Errors and warnings of the service layer. Deck problems come from `@pnyx/core` and `@pnyx/render`. */
export const APP_CATALOG = {
  E_FS_NOT_FOUND: {
    message: 'The file or folder "{path}" does not exist.',
    fix: 'Check the path. Paths are relative to the project folder.',
  },
  E_FS_OUTSIDE_ROOT: {
    message: 'The path "{path}" is outside the project folder, so nothing was read or written.',
    fix: 'Use a folder inside the project ({root}), or run pnyx from a parent folder that holds both the deck and this path.',
  },
  E_FS_SYMLINK_ESCAPE: {
    message: 'The path "{path}" leads through a link to a place outside the project folder.',
    fix: 'Replace the link with a real file inside {root}.',
  },
  E_FS_EXISTS: {
    message: '"{path}" already exists.',
    fix: 'Choose another name or pass --force to replace it.',
  },
  E_FS_NOT_EMPTY: {
    message: 'The folder "{path}" is not empty.',
    fix: 'Choose an empty folder or pass --force.',
  },
  E_FS_TOO_LARGE: {
    message: 'The file "{path}" is larger than {max} bytes.',
    fix: 'Use a smaller file.',
  },
  E_FS_IO: {
    message: 'Could not access "{path}": {detail}',
    fix: 'Check the permissions of the folder.',
  },
  E_CLI_DEP_PLAYWRIGHT: {
    message: 'This command needs Playwright, which is not installed.',
    fix: 'Run `npm install playwright-core` and `npx playwright install chromium`.',
  },
  E_CLI_DEP_BROWSER: {
    message: 'Playwright could not start Chromium: {detail}',
    fix: 'Run `npx playwright install chromium`.',
  },
  E_CLI_DEP_PDFLIB: {
    message: 'PDF outline, notes and --with-steps need @cantoo/pdf-lib, which is not installed.',
    fix: 'Run `npm install @cantoo/pdf-lib` or leave out those options.',
  },
  E_CLI_DEP_LINT: {
    message: 'The browser lint needs the package `@pnyx/lint`, which is not installed.',
    fix: 'Run `npm install @pnyx/lint playwright-core`.',
  },
  E_CLI_DEP_MCP: {
    message: 'The MCP server is not installed.',
    fix: 'Run `npm install @pnyx/mcp`, then `pnyx mcp` again.',
  },
  E_CLI_LINT_FAILED: {
    message: 'The lint found {count} errors, so the build stopped.',
    fix: 'Fix the errors listed above or pass --no-lint to build anyway.',
  },
  E_CLI_BUILD_ASSET_MISSING: {
    message: 'The file "{path}" is referenced but missing.',
    fix: 'Put the file at that path inside the deck folder.',
  },
  E_CLI_TEMPLATE_NOT_FOUND: {
    message: 'There is no template named "{name}".',
    fix: 'Run `pnyx template list` to see the templates.',
  },
  E_CLI_TEMPLATE_INVALID: {
    message: 'The template "{name}" is not valid: {detail}',
    fix: 'Fix template.pnyx, see docs/reference/format.md.',
  },
  E_CLI_THEME_NOT_FOUND: {
    message: 'There is no theme "{name}".',
    fix: 'Run `pnyx theme list` to see the themes.',
  },
  E_THEME_IMPORT_UNSUPPORTED: {
    message: '"{path}" is not an HTML page, so no theme can be read from it.',
    fix: 'Pass the .html file of the deck or page. Screenshots and other files are not read, and no page is fetched from the network.',
  },
  E_THEME_IMPORT_EMPTY: {
    message: 'Nothing usable was found in "{path}": no colours, no fonts and no background.',
    fix: 'Check that the page sets its look in CSS, in a style element or a linked local stylesheet. Scripts are never run.',
  },
  E_THEME_IMPORT_TOO_LARGE: {
    message: 'The page "{path}" is larger than {max} bytes.',
    fix: 'Import a smaller page, or save the deck without embedded pictures.',
  },
  E_CLI_NAME_INVALID: {
    message: 'The name "{name}" is not valid.',
    fix: 'Use lowercase letters, digits and hyphens, starting with a letter, 48 characters at most.',
  },
  E_CLI_RANGE_INVALID: {
    message: 'The range "{value}" is not valid.',
    fix: 'Use slide numbers such as 3, 2-5 or 1,4-6.',
  },
  E_CLI_RECIPE_NOT_FOUND: {
    message: 'There is no recipe named "{name}".',
    fix: 'Use one of: {known}. Run `pnyx recipes` to list them.',
  },
  E_CLI_SIZE_INVALID: {
    message: 'The size "{value}" is not valid.',
    fix: 'Use --size WIDTHxHEIGHT such as 1280x720, or --width and --height alone, each from {min} to {max} pixels.',
  },
  E_CLI_SLIDE_NOT_FOUND: {
    message: 'There is no slide with the id "{id}".',
    fix: 'Run `pnyx validate --json` to list the slide ids.',
  },
  E_CLI_SERVE_PORT_IN_USE: {
    message: 'The port {port} is already in use.',
    fix: 'Pass --port with another number.',
  },
  E_CLI_SERVE_NO_BUILD: {
    message: 'There is nothing to serve in "{path}".',
    fix: 'Run `pnyx build` first.',
  },
  E_CLI_SERVE_NET_NOT_ACCEPTED: {
    message: 'The build in "{path}" needs --accept-network {presets} to serve ({hosts}).',
    fix: 'Run again with --accept-network {presets}, or build the deck again without the hosts.',
  },
  E_CLI_NET_OWN_ORIGIN: {
    message: 'The accepted host "{host}" is the address of this server on port {port}.',
    fix: 'A deck must not frame the server that shows it. Accept the origin of your own app on another port.',
  },
  E_CLI_EXPORT_FAILED: {
    message: 'The export failed: {detail}',
    fix: 'Run `pnyx doctor` to check the browser setup.',
  },
  E_CLI_ICON_INVALID: {
    message: 'The icon file "{path}" is not a safe SVG: {detail}',
    fix: 'Use a plain SVG with a viewBox, no scripts and no external references.',
  },
  E_CLI_BATCH_INVALID: {
    message: 'The batch file "{path}" is not valid JSON: {detail}',
    fix: 'Write a JSON object like {"operations": [...]}, see docs/reference/format.md.',
  },
  E_CLI_EDIT_BODY: {
    message: 'The edit request is not valid: {detail}',
    fix: 'Send slideId, field (notes, text or new-slide), baseHash and patch, see docs/reference/runtime-contract.md.',
  },
  E_CLI_EDIT_NOT_FOUND: {
    message: 'The text to replace was not found exactly once in slide "{slide}".',
    fix: 'Reload the presenter page and edit the text again.',
  },
  E_CLI_AGENT_SESSION: {
    message:
      '"pnyx {command}" changes files outside the deck and is not run from an agent session ({client}).',
    fix: 'Ask the person to run the command in their own terminal.',
  },
  E_CLI_NEEDS_TERMINAL: {
    message: '"pnyx {command}" asks for a confirmation and there is no terminal.',
    fix: 'Run it in a terminal, or add --yes to confirm in advance.',
  },
  E_CLI_NOT_CONFIRMED: {
    message: 'Nothing was changed: the answer was no.',
    fix: 'Run the command again and confirm to continue.',
  },
  E_CLI_FORMAT_NEWER: {
    message: '{file} has {format} format version {found}, this pnyx reads up to {supported}.',
    fix: 'Update pnyx, or restore an older copy of the file. `pnyx doctor` lists every file.',
  },
  E_CLI_MIGRATE_NEEDED: {
    message: '{count} file(s) use an older format.',
    fix: 'Run `pnyx migrate --dry-run` to see the changes, then `pnyx migrate --write`.',
  },
  E_CLI_MIGRATE_FAILED: {
    message: '{file} could not be upgraded: {detail}',
    fix: 'Fix the file by hand. Nothing was written.',
  },
  E_CLI_UPDATE_FAILED: {
    message: 'The registry could not be asked: {detail}',
    fix: 'Check the network. Nothing else was changed. You can read the releases page instead.',
  },
  E_CLI_MCP_CONFIG_UNKNOWN_CLIENT: {
    message: 'There is no MCP client "{client}".',
    fix: 'Use one of: {known}.',
  },
  E_CLI_MCP_CONFIG_PATH: {
    message: '"{path}" cannot be written: {detail}',
    fix: 'Use a path to a config file that does not hold the pnyx server yet, and never a Claude settings or hook file.',
  },
  E_CLI_EXTENSION_UNSUPPORTED: {
    message: '{detail}',
    fix: 'Update pnyx or use a supported option.',
  },
  E_CLI_USAGE_BAD_VALUE: {
    message: 'The value "{value}" is not valid for {option}.',
    fix: '{expected}',
  },
  ...AGENT_CATALOG,
  ...EXPORT_CATALOG,
} as const satisfies Record<string, MessageEntry>;

export type AppCode = keyof typeof APP_CATALOG;
