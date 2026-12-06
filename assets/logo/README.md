# pnyx logo files

Monochrome only: near-black `#111111` and off-white `#fafafa`. `dark` files carry light ink for dark backgrounds, `light` files carry dark ink for light backgrounds.

| File | Use |
| --- | --- |
| `mark-dark.svg`, `mark-light.svg` | The P alone, tight viewBox, transparent. Avatars, slide corners, small placements above 24 px. |
| `mark-currentcolor.svg` | The same mark in `currentColor` for inline use in HTML and icon systems. |
| `logo-dark.svg`, `logo-light.svg` | Horizontal lockup, mark and wordmark on one baseline. Default logo. |
| `logo-currentcolor.svg` | Horizontal lockup in `currentColor` for inline use. |
| `logo-stacked-dark.svg`, `logo-stacked-light.svg` | Stacked lockup for square or narrow spaces. |
| `favicon.svg` | Small-size drawing (wider slit, heavier strokes) with `prefers-color-scheme` handled inside the file. |
| `favicon.ico` | 16, 32 and 48 px of the small-size drawing, dark ink on an off-white tile so it reads on any tab colour. |
| `apple-touch-icon.png`, `apple-touch-icon-light.png` | 180 px, opaque, dark and light ground. |
| `icon-192.png`, `icon-512.png` | Web app icons, off-white mark on `#111`. |
| `maskable-512.png` | Web app icon with the mark inside the 80 percent safe zone. |
| `avatar-512.png` | Profile picture for the repository and package registries. |
| `social-preview.png`, `social-preview-light.png` | 1280 x 640 link preview with lockup, tagline and pronunciation. |
| `gen.py` | Generates all of the above. |
| `fonts/Newsreader-VF.ttf`, `fonts/OFL.txt`, `FONT-LICENSE.md` | Wordmark font and its license. |

The repository root also carries `assets/logo.svg`, `assets/logo-light.svg` and `assets/logo-dark.svg`, written by the same script, which the README references.

## Regenerate

```sh
uv run --with pillow --with fonttools --with playwright python assets/logo/gen.py
```

Chromium for Playwright is required. If the Python Playwright build does not match the installed browser, the script uses any Chromium found in `~/Library/Caches/ms-playwright`, or the path in `PNYX_CHROMIUM`. `PNYX_FONT` points the script at another copy of the Newsreader variable font; by default it uses `fonts/Newsreader-VF.ttf`.
