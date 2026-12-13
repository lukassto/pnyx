// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { ExtendCode } from './codes';

/** Messages for trust, sanitizing, scoped CSS and layout templates. Texts use `{name}` placeholders. */
export const EXTEND_MESSAGES: Record<ExtendCode, MessageEntry> = {
  E_SCHEMA_RESERVED_NAME: {
    message: 'The name "{name}" is reserved for the renderer.',
    fix: 'Do not start class names or ids with "pnx-" or "s-".',
  },
  E_SCHEMA_BACKGROUND_INVALID: {
    message:
      'The background "{detail}" is not a preset, a colour, "image:<path>" or "video:<path>".',
    fix: 'Use a preset such as "aurora", a colour such as "#112233", or "image:images/bg.jpg".',
  },
  E_SCHEMA_DATA_INVALID: {
    message: 'The data of the custom slide has too many keys.',
    fix: 'Keep the data to the fields that the layout declares.',
  },
  E_TRUST_REQUIRED: {
    message: '{feature} needs the trust level "{needed}", this deck is "{level}".',
    fix: 'Ask the person who owns the deck, then set "trust: {needed}" in the frontmatter.',
  },
  E_TRUST_CONFIRM_REQUIRED: {
    message: 'The batch raises the trust level from "{from}" to "{to}" without confirmation.',
    fix: 'Ask the person who owns the deck. Only after a yes, repeat the batch with confirmTrust set.',
  },
  E_TRUST_HTML_TAG: {
    message: 'The HTML tag <{tag}> is not allowed and was removed.',
    fix: 'Use structure, text, svg and img tags only. Scripts, styles, frames and forms are never allowed.',
  },
  E_TRUST_HTML_STYLE: {
    message:
      'A style declaration on <{tag}> was removed ({reason}). The other declarations of the style stay.',
    fix: 'Use a property from the sanitizer reference, or move the rule into custom.css or a layout.',
  },
  E_TRUST_HTML_ATTR: {
    message: 'The attribute "{attr}" on <{tag}> was removed: {reason}.',
    fix: 'Use class, a safe inline style, a https, mailto or relative link, or an image from the deck folder.',
  },
  E_TRUST_HTML_LIMIT: {
    message: 'The HTML exceeds a limit: {detail}.',
    fix: 'Shorten or split the HTML, or move the content to typed slides.',
  },
  E_TRUST_CSS_REJECTED: {
    message: 'The CSS was rejected: {detail}.',
    fix: 'Remove @import, external url(), expression() and rules that target html, body or :root.',
  },
  E_TRUST_CSS_LIMIT: {
    message: 'The CSS exceeds a limit: {detail}.',
    fix: 'Shorten the stylesheet.',
  },
  E_TRUST_FILE_IGNORED: {
    message: 'The file "{file}" was ignored because the deck trust level is "{level}".',
    fix: 'Set "trust: {needed}" in the frontmatter, after asking the person who owns the deck.',
  },
  E_TRUST_CUSTOM_CODE: {
    message: 'This deck runs {count} local script file(s) under the trust level "custom".',
    fix: 'Check the scripts before you present. They cannot reach the network.',
  },
  E_TEMPLATE_SYNTAX: {
    message: 'Layout template, position {position}: {detail}.',
    fix: 'Use {{field}}, {{{md field}}}, {{#each}}, {{#if}}, {{icon "name"}} and {{asset "path"}} only.',
  },
  E_TEMPLATE_LIMIT: {
    message: 'Layout template limit reached: {detail}.',
    fix: 'Simplify the template or shorten the lists it loops over.',
  },
  E_TEMPLATE_PARTIAL: {
    message: 'The component "{name}" does not exist or nests too deeply.',
    fix: 'Add components/{name}.html or remove the reference.',
  },
  E_TEMPLATE_RESOURCE: {
    message: 'The {kind} "{name}" in the layout template does not exist.',
    fix: 'Pick a name from the icon registry, or add the file to the deck folder.',
  },
  E_TEMPLATE_DATA: {
    message: 'The data of the slide does not match the layout "{layout}": {detail}.',
    fix: 'Fill the fields that layouts/{layout}/layout.pnyx declares.',
  },
  E_RENDER_ANIM_UNKNOWN: {
    message: 'The animation preset "{name}" is not defined, so the element will not animate.',
    fix: 'Use a built-in preset such as fade-up, or define the keyframes in the theme pack.',
  },
  E_TEMPLATE_UNKNOWN_LAYOUT: {
    message: 'There is no layout named "{layout}".',
    fix: 'Add layouts/{layout}/layout.html or use one of: {available}.',
  },
};
