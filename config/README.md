# Config

Environment and design values of pnyx, in two files. The decision and the boundary of what is config are in [ADR 0058](../docs/adr/0058-yaml-config-for-environment-and-design-values.md).

- `defaults.yaml`: hosts, ports, URLs, file and folder names, timeouts and delays.
- `theme.yaml`: colours and design tokens. Its `css` section also becomes a stylesheet: `packages/runtime/css/tokens.css`.
- `schema.ts` and `schema-css.ts`: the one schema. `targets.ts`: which package reads which shared key. Editors validate the YAML with `defaults.schema.json` and `theme.schema.json`.

Change a value in the YAML, then run `pnpm config:generate`. It writes `src/config/generated.ts` in each package that reads the value. `pnpm config:check` fails when a generated file is out of date.

To add a value, add the key to the YAML and to `schema.ts`, generate, and read it in the package's `src/config/defaults.ts`. A value that two packages need goes under `shared` and gets its target packages in `SHARED_TARGETS` in `targets.ts`.

## Chrome colour tokens

`css.chrome` in `theme.yaml` holds every colour of the speaker page and the deck chrome. The generator writes it to `packages/runtime/css/tokens.css`, and the stylesheets next to it use only `var(--pnx-chrome-*)`. `pnpm colours:check` fails on a literal colour anywhere else. The reasons are in [ADR 0058](../docs/adr/0058-yaml-config-for-environment-and-design-values.md#colours-of-the-stylesheets).

Groups:

- `tones`: palette steps (`--pnx-chrome-tone-black`, `-red`, ...). Only the groups below refer to them.
- `fixed`: roles that look the same in every scheme (`blackout`, `mark-red`, `pointer-fill`, ...).
- `schemes`: one value per scheme for each of `bg`, `bg-alt`, `surface`, `text`, `muted`, `dim`, `border`, `success`, `danger`, `accent`, `accent-alt`, `shadow` and `overlay`. `fallback` is `auto` without deck colours.
- `follow`: the deck variable that `auto` reads for each token. `followAlways` lists the tokens that read it in every scheme.

The presenter's appearance (`auto`, `light`, `dark`) is the `data-pnx-chrome` attribute on `<html>`, so switching is one attribute change. To tune a scheme, edit its values. To add one, add a block under `schemes` with all thirteen tokens and a selector for it in `scripts/chrome-tokens.mjs`. A rule in a stylesheet never changes, because rules name roles (`surface`, `danger`, `overlay`), not colours.

Other stylesheets follow the same rule with their own token files: `site/src/styles/palette.css` for the site, `--pnx-*` tokens from the theme compiler and `tokenCss()` for slides.
