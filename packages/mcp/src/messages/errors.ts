// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Errors of the MCP layer. Codes never change meaning. Lower layers keep their own `E_*` codes. */
export const MCP_MESSAGES = {
  E_MCP_THEME_GUARD: {
    message:
      'The batch changes the theme ({theme}), and the person who owns the deck has not agreed to that.',
    fix: 'Keep the current theme. If the person asked for a new look, retry with allowThemeChange true.',
  },
  E_MCP_TRUST_CEILING: {
    message:
      'This server allows trust level "{ceiling}" at most, the batch needs "{needed}". Raising trust is the decision of the person who owns the deck.',
    fix: 'Use typed slides instead, or ask the person to start the server with {env}={needed}.',
  },
  E_MCP_UNKNOWN_SLIDE: {
    message: 'The deck has no slide with the id "{id}".',
    fix: 'Call deck_get for the ids. Valid ids: {known}.',
  },
  E_MCP_TOO_MANY_IMAGES: {
    message: 'Asked for {count} slide images, the limit is {max} per call.',
    fix: 'Ask for fewer slides, or render the contact sheet and then single slides.',
  },
  E_MCP_UNKNOWN_SECTION: {
    message: 'Unknown section "{section}".',
    fix: 'Use one of {allowed}.',
  },
  E_MCP_TEMPLATE_UNKNOWN: {
    message: 'There is no template named "{name}".',
    fix: 'Call deck_templates without a name for the list.',
  },
  E_MCP_NO_BROWSER: {
    message: 'Slide images and the browser lint need Chromium, and it is not available.',
    fix: 'Run `npx -y @pnyx/cli doctor` and follow its install line, or use deck_validate without browser.',
  },
  E_MCP_RESULT_CUT: {
    message: 'The result was cut at {max} characters.',
    fix: 'Ask for fewer slides with the slides argument.',
  },
  E_MCP_BAD_PATH: {
    message: 'The path in "{field}" contains control characters.',
    fix: 'Use a plain relative path such as "talk" or "talk/deck.md".',
  },
  E_MCP_OUTPUT_IN_SOURCE: {
    message:
      'The output folder "{output}" would write index.html and notes.html into the source of the deck ("{dir}").',
    fix: 'Leave out unset to build into "{default}", or name a dedicated subfolder such as "{default}".',
  },
  E_MCP_PLACEHOLDER_BUILD: {
    message: 'Slide {slide} still has placeholder text ("{phrase}"), so the build is refused.',
    fix: 'Replace the text with the real text, or remove the slide. Use noLint only when the person knows.',
  },
  E_MCP_INTERNAL: {
    message: 'The tool failed in an unexpected way: {detail}',
    fix: 'This is a bug in pnyx. Report it with the tool name and the arguments.',
  },
} as const satisfies Record<string, { message: string; fix?: string }>;

export type McpCode = keyof typeof MCP_MESSAGES;
