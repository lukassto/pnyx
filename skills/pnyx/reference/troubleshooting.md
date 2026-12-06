# Troubleshooting

| Symptom | Cause | What to do |
| --- | --- | --- |
| `[E_MCP_NO_BROWSER]` or `E_LINT_BROWSER_UNAVAILABLE` | Chromium is not installed. | Run `npx -y @pnyx/cli doctor` and tell the person the install line it prints. Validation without `browser` still works. Do not skip the visual check silently: say that you could not look at the slides. |
| `E_SCHEMA_TEXT_TOO_LONG` | A text is over its limit. | Shorten it, or split the slide and move detail into the notes. |
| `E_SCHEMA_UNKNOWN_FIELD` | A field the slide type does not have. | Read the fix hint, it names the closest field. Check `reference/layouts.md`. |
| `E_TRUST_REQUIRED` | An `html` or `custom` slide in a strict deck. | Use a typed slide. If you need it, follow `reference/trust-levels.md`. |
| `E_TRUST_CONFIRM_REQUIRED` | The batch raises trust without confirmation. | Ask the person. Retry with `confirmTrust` only after a yes. |
| `[E_MCP_THEME_GUARD]` | The batch changes the theme. | Keep the theme. If the person asked for a new look, retry with `allowThemeChange`. |
| `[E_MCP_TRUST_CEILING]` | The server caps the trust level. | Tell the person. They set `PNYX_MCP_MAX_TRUST` in the client config. |
| `E_FILE_HEADER_EXPECTED`, `E_FILE_KIND_MISMATCH` | A theme, template or layout file lacks its header or has another kind. | Start the file with `pnyx: theme` (or `template`, `layout`) and `v: 1`. Old `.yaml` names still work, `pnyx migrate --write` renames them. |
| `E_FS_OUTSIDE_ROOT`, `E_FS_SYMLINK_ESCAPE` | The path leaves the workspace. | Use a path inside the project. Never try another route to the same file. |
| `E_CLI_LINT_FAILED` on build | The lint gate found errors. | Fix them. Run `deck_render` to see them. |
| Slides look empty or cramped | Too little or too much content. | Merge or split slides, vary the layout. |
