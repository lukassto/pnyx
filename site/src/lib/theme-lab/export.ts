import { stringify } from 'yaml';
import type { Theme } from '@pnyx/core';

export const THEME_FILE = 'theme.pnyx';
export const APPLY_COMMAND = `pnyx theme apply ./${THEME_FILE}`;

/** The theme as the `theme.pnyx` file the CLI reads, with its header. Keys keep the order of the schema. */
export function themeYaml(theme: Theme): string {
  const { name, label, mode, aspect, colors, fonts, fontFiles, scale, radius, spacing } = theme;
  const ordered = { name, label, mode, aspect, colors, fonts, fontFiles, scale, radius, spacing };
  const clean = JSON.parse(JSON.stringify(ordered)) as object;
  return `pnyx: theme\nv: 1\n# Apply it with: ${APPLY_COMMAND}\n${stringify(clean, { lineWidth: 0 })}`;
}
