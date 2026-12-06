# SPDX-FileCopyrightText: 2026 Lukas Stoll
# SPDX-License-Identifier: MIT

"""Builds the subset woff2 files that pnyx embeds into decks.

Usage (never needs Homebrew, fontTools lives in a throwaway virtual environment):

    python3 -m venv /tmp/pnyx-fonts && /tmp/pnyx-fonts/bin/pip install fonttools brotli
    /tmp/pnyx-fonts/bin/python -I scripts/build-fonts.py <source-dir> fonts

<source-dir> holds one folder per font id with `<id>.ttf` (a variable font from the Google Fonts
repository, folder `ofl/<id>`) and its `OFL.txt`. The script pins the optical size axis, limits the
weight axis, subsets to Latin plus Cyrillic and writes `<id>.woff2`, `licenses/<id>-OFL.txt` and
`manifest.json`. Run `pnpm --filter @pnyx/render fonts:embed` afterwards to regenerate the
TypeScript modules.
"""

import io
import json
import shutil
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

# id: (family, weight range kept, pinned axes, source folder URL for the licence note)
FONTS = {
    "inter": ("Inter", (400, 800), {"opsz": 28}, "https://github.com/rsms/inter"),
    "geist": ("Geist", (400, 800), {}, "https://github.com/vercel/geist-font"),
    "geistmono": ("Geist Mono", (400, 700), {}, "https://github.com/vercel/geist-font"),
    "jetbrainsmono": ("JetBrains Mono", (400, 700), {}, "https://github.com/JetBrains/JetBrainsMono"),
    "sourceserif4": ("Source Serif 4", (400, 700), {"opsz": 36}, "https://github.com/adobe-fonts/source-serif"),
    "sourcesans3": ("Source Sans 3", (400, 700), {}, "https://github.com/adobe-fonts/source-sans"),
    "sourcecodepro": ("Source Code Pro", (400, 700), {}, "https://github.com/adobe-fonts/source-code-pro"),
    "spacegrotesk": ("Space Grotesk", (400, 700), {}, "https://github.com/floriankarsten/space-grotesk"),
    "manrope": ("Manrope", (400, 800), {}, "https://github.com/googlefonts/manrope"),
}

# Latin, Latin Extended-A, punctuation, arrows and symbols the renderers use, Cyrillic.
UNICODES = (
    "U+0020-007E,U+00A0-00FF,U+0100-017F,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,"
    "U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+2030,U+2039-203A,U+2044,U+2074,U+20AC,U+2116,"
    "U+2122,U+2190-2193,U+2212,U+2215,U+2713,U+2715,U+25CF,U+FEFF,U+FFFD,"
    "U+0400-045F,U+0490-0491,U+04B0-04B1"
)
FEATURES = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "tnum", "pnum", "lnum", "case", "zero"]


def cyrillic_covered(font: TTFont) -> bool:
    cmap = font.getBestCmap()
    return all(code in cmap for code in range(0x0410, 0x0450))


def build(font_id: str, source: Path, out: Path) -> dict:
    family, weights, pins, home = FONTS[font_id]
    font = TTFont(source / font_id / f"{font_id}.ttf")
    limits = {"wght": weights, **pins}
    font = instancer.instantiateVariableFont(font, limits)
    # Reload from bytes: subsetting an instanced font in memory trips over lazily loaded glyph data.
    buffer = io.BytesIO()
    font.save(buffer)
    buffer.seek(0)
    font = TTFont(buffer)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = FEATURES
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.hinting = False
    options.unicodes = subset.parse_unicodes(UNICODES)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=options.unicodes)
    subsetter.subset(font)
    target = out / f"{font_id}.woff2"
    font.flavor = "woff2"
    font.save(target)
    shutil.copyfile(source / font_id / "OFL.txt", out / "licenses" / f"{font_id}-OFL.txt")
    return {
        "id": font_id,
        "family": family,
        "file": target.name,
        "weights": list(weights),
        "bytes": target.stat().st_size,
        "latin": True,
        "cyrillic": cyrillic_covered(TTFont(target)),
        "home": home,
    }


def main() -> None:
    source, out = Path(sys.argv[1]), Path(sys.argv[2])
    (out / "licenses").mkdir(parents=True, exist_ok=True)
    manifest = [build(font_id, source, out) for font_id in FONTS]
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    for entry in manifest:
        print(f"{entry['family']:18} {entry['bytes']:7} bytes  cyrillic={entry['cyrillic']}")


if __name__ == "__main__":
    main()
