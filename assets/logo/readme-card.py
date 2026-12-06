# SPDX-FileCopyrightText: 2026 Lukas Stoll
# SPDX-License-Identifier: MIT
"""Builds the README header card (light and dark) from the stacked logo.

Run: python3 -I assets/logo/readme-card.py
Writes assets/readme-card-light.svg and assets/readme-card-dark.svg.
"""
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent
W, H = 960, 360
LOGO_W = 84
ITEMS = ("CLI", "MCP server", "Agent skill")
TAGLINE = "Slide decks as one text file."
SUB = "pnyx (p-niks) \u00b7 with a synced speaker page"
FONT = "ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"

THEMES = {
    "light": dict(bg="#ffffff", edge="#dcdde3", ink="#111111", word="#585858", mute="#6a6d79", rule="#e6e7ec", accent="#0f766e", glow="#0f766e", glow_o="0.07"),
    "dark": dict(bg="#0f1013", edge="#2a2c33", ink="#f4f4f5", word="#b3b4b6", mute="#9a9ca6", rule="#25272d", accent="#2dd4bf", glow="#2dd4bf", glow_o="0.10"),
}


def logo_paths():
    svg = (HERE / "logo-stacked-light.svg").read_text()
    mark, word = re.findall(r' d="([^"]+)"', svg)
    return mark, word


# Wordmark box in its own units (the path is drawn at scale 0.01 in the stacked logo).
WORD_CX, WORD_TOP, WORD_BOTTOM = 2562.7, -1061.25, 613.0
MARK_W, MARK_H = 68, 84
WORD_GROW = 1.3  # the wordmark is drawn this much larger than in the stacked logo
GAP = 22  # pixels between the mark and the wordmark


def card(name: str) -> str:
    t = THEMES[name]
    mark, word = logo_paths()
    k = LOGO_W / MARK_W
    mark_h = MARK_H * k
    sw = k * WORD_GROW / 100
    lx, ly = (W - LOGO_W) / 2, 40
    base_y = ly + mark_h + GAP - WORD_TOP * sw
    word_bottom = base_y + WORD_BOTTOM * sw
    tag_y = word_bottom + 50
    sub_y = tag_y + 26
    rule_y = H - 78
    col = W / len(ITEMS)
    items = []
    for i, label in enumerate(ITEMS):
        cx = col * i + col / 2
        items.append(
            f'<circle cx="{cx - 4.1 * len(label) - 12:.1f}" cy="{rule_y + 41}" r="3.5" fill="{t["accent"]}"/>'
            f'<text x="{cx:.1f}" y="{rule_y + 46}" text-anchor="middle" font-size="15" font-weight="600" letter-spacing=".2" fill="{t["ink"]}">{label}</text>'
        )
    seps = "".join(
        f'<line x1="{col * i:.1f}" y1="{rule_y + 22}" x2="{col * i:.1f}" y2="{rule_y + 58}" stroke="{t["rule"]}"/>'
        for i in range(1, len(ITEMS))
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="pnyx (p-niks): agent-made slide decks as one text file, with a synced speaker page.">
<defs><radialGradient id="g" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="{t["glow"]}" stop-opacity="{t["glow_o"]}"/><stop offset="1" stop-color="{t["glow"]}" stop-opacity="0"/></radialGradient>
<clipPath id="c"><rect x=".5" y=".5" width="{W - 1}" height="{H - 1}" rx="20"/></clipPath></defs>
<rect x=".5" y=".5" width="{W - 1}" height="{H - 1}" rx="20" fill="{t["bg"]}"/>
<g clip-path="url(#c)"><rect width="{W}" height="{H}" fill="url(#g)"/></g>
<rect x=".5" y=".5" width="{W - 1}" height="{H - 1}" rx="20" fill="none" stroke="{t["edge"]}"/>
<path fill="{t["ink"]}" fill-rule="evenodd" transform="translate({lx - 14 * k:.2f} {ly - 8 * k:.2f}) scale({k:.4f})" d="{mark}"/>
<path fill="{t["word"]}" transform="translate({W / 2} {base_y:.2f}) scale({sw:.5f}) translate({-WORD_CX} 0)" d="{word}"/>
<g font-family="{FONT}" text-anchor="middle">
<text x="{W / 2}" y="{tag_y:.1f}" font-size="26" font-weight="650" letter-spacing="-.3" fill="{t["ink"]}">{TAGLINE}</text>
<text x="{W / 2}" y="{sub_y:.1f}" font-size="14" fill="{t["mute"]}">{SUB}</text>
<line x1="0" y1="{rule_y}" x2="{W}" y2="{rule_y}" stroke="{t["rule"]}"/>
{seps}
{"".join(items)}
</g>
</svg>
'''


for n in THEMES:
    (OUT / f"readme-card-{n}.svg").write_text(card(n))
    print("wrote", OUT / f"readme-card-{n}.svg")
