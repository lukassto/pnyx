#!/usr/bin/env python3
"""Generate the pnyx logo set into this folder.

Run from anywhere:

    uv run --with pillow --with fonttools --with playwright python assets/logo/gen.py

Needs Chromium for Playwright (`playwright install chromium`). Everything is derived
from the geometry below and the bundled Newsreader variable font (fonts/Newsreader-VF.ttf,
OFL, see FONT-LICENSE.md). To use another copy of the font set PNYX_FONT=/path/to/font.ttf.
Pass `--sheet <out.png>` to also write a contact sheet of the finished set.
"""
from __future__ import annotations

import io
import os
import struct
import sys
import tempfile
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image

HERE = Path(__file__).resolve().parent
FONT = Path(os.environ.get("PNYX_FONT", HERE / "fonts" / "Newsreader-VF.ttf"))

INK, PAPER = "#111111", "#fafafa"  # the only two colours of the identity
TAGLINE = "Agent-made slide decks with a synced speaker view"
PRONOUNCE = "pnyx (p-niks)"

# Wordmark: Newsreader at opsz 24, weight tuned so its stems match the mark stems.
WORD_WGHT, WORD_OPSZ = 620, 24

# ---- the mark ---------------------------------------------------------------
# Main mark on a 100-unit integer grid: double stem (deck and notes), slab head and foot, D bowl.
MAIN = dict(a=14, s1l=24, s1r=35, s2l=43, s2r=54, top=8, head_bot=16, foot_top=82, bottom=92,
            foot_right=64, R=26, ring=10)
# Small-size drawing on a 32-unit grid (1 unit = 0.5 px at 16 px): wider slit, heavier strokes,
# fewer details. Not a scaled copy: proportions are re-drawn for 16 to 48 px.
SMALL = dict(a=3, s1l=5, s1r=10, s2l=13, s2r=18, top=2, head_bot=4, foot_top=27, bottom=30,
             foot_right=20, R=9, ring=5)


def mark_path(p: dict, dx: float = 0) -> str:
    """One evenodd path: outer contour, the slit between the stems and the bowl counter."""
    a, s1l, s1r, s2l, s2r = (p[k] + dx for k in ("a", "s1l", "s1r", "s2l", "s2r"))
    top, hb, ft, bot, fr = p["top"], p["head_bot"], p["foot_top"], p["bottom"], p["foot_right"] + dx
    R, ring = p["R"], p["ring"]
    cx, r = s2r + 2, R - ring
    outer = (f"M{a} {top}H{cx}A{R} {R} 0 1 1 {cx} {top + 2 * R}H{s2r}V{ft}H{fr}V{bot}H{a}V{ft}H{s1l}"
             f"V{hb}H{a}Z")
    slit = f"M{s1r} {hb}H{s2l}V{ft}H{s1r}Z"
    counter = f"M{s2r} {top + ring}H{cx}A{r} {r} 0 1 1 {cx} {top + 2 * R - ring}H{s2r}Z"
    return outer + slit + counter


def mark_box(p: dict) -> tuple[float, float, float, float]:
    """ink bounding box x0, y0, x1, y1"""
    return p["a"], p["top"], p["s2r"] + 2 + p["R"], p["bottom"]


# ---- the wordmark -------------------------------------------------------------
_font_cache: dict = {}


def _font(wght: int = WORD_WGHT) -> TTFont:
    if wght not in _font_cache:
        vf = TTFont(FONT)
        _font_cache[wght] = instancer.instantiateVariableFont(vf, {"wght": wght, "opsz": WORD_OPSZ})
    return _font_cache[wght]


def fmt(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".")


def word(text: str = "pnyx", tracking: int = 0, wght: int = WORD_WGHT):
    """outlined text on a baseline at y=0, x-height scaled to 1000: (path d, advance, ink x0, ink x1, ink y0, ink y1)"""
    font = _font(wght)
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
    s = 1000 / font["OS/2"].sxHeight
    x, parts, bp = 0.0, [], BoundsPen(gs)
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs, ntos=lambda v: fmt(v))
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x * s, 0)))
        gs[g].draw(TransformPen(bp, (s, 0, 0, -s, x * s, 0)))
        parts.append(pen.getCommands())
        x += hmtx[g][0] + tracking
    x0, y0, x1, y1 = bp.bounds
    return " ".join(parts), x * s, x0, x1, y0, y1


WORD_D, WORD_ADV, WX0, WX1, WY0, WY1 = word()  # y0 is negative (above baseline), y1 positive (descender)


# ---- svg building --------------------------------------------------------------
def wrap(vb: tuple[float, float, float, float], inner: str, scale: float = 4, extra: str = "") -> str:
    x, y, w, h = vb
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fmt(x)} {fmt(y)} {fmt(w)} {fmt(h)}" '
            f'width="{fmt(w * scale)}" height="{fmt(h * scale)}"{extra}>{inner}</svg>\n')


def mark_svg(fill: str) -> str:
    x0, y0, x1, y1 = mark_box(MAIN)
    d = mark_path(MAIN)
    return wrap((x0, y0, x1 - x0, y1 - y0),
                f'<path fill="{fill}" fill-rule="evenodd" d="{d}"/>', scale=4,
                extra=' role="img" aria-label="pnyx"')


# horizontal lockup: mark foot and word baseline share a line; x-height set so word stems match mark stems
H_XH, H_GAP = 43, 20
# stacked lockup: mark centred above the word
V_WORD_WIDTH = 0.85  # width of the word as a share of the mark width
V_WORD_WGHT = 560  # lighter than the horizontal lockup: the word is small here
V_GAP_RATIO = 0.22  # gap between mark and word, as a share of the word x-height
V_WORD_MIX = 0.70  # the word is drawn in this share of the ink, mixed into the ground as a solid colour


def _mix(ink: str, ground: str, share: float) -> str:
    a, b = (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (ink, ground))
    return "#" + "".join(f"{round(x * share + y * (1 - share)):02x}" for x, y in zip(a, b))


def lockup_h(fill: str) -> str:
    x0, y0, x1, y1 = mark_box(MAIN)
    k = H_XH / 1000
    wx = x1 + H_GAP - WX0 * k  # word ink starts H_GAP after the mark
    base = y1  # baseline = bottom of the foot slab
    right = wx + WX1 * k
    bottom = base + WY1 * k
    d = mark_path(MAIN)
    inner = (f'<path fill="{fill}" fill-rule="evenodd" d="{d}"/>'
             f'<path fill="{fill}" transform="translate({fmt(wx)} {fmt(base)}) scale({fmt(k)})" d="{WORD_D}"/>')
    return wrap((x0, y0, right - x0, bottom - y0), inner, scale=4, extra=' role="img" aria-label="pnyx"')


def lockup_v(fill: str, ground: str | None = None) -> str:
    """Mark on top, the word centred beneath it, smaller and softer. `ground` is the page colour the
    word colour is mixed into (a solid value renders the same in every SVG consumer)."""
    x0, y0, x1, y1 = mark_box(MAIN)
    d_word, _, wx0, wx1, _, wy1 = word(wght=V_WORD_WGHT)
    ww = V_WORD_WIDTH * (x1 - x0)
    k = ww / (wx1 - wx0)
    xh = k * 1000  # x-height in lockup units (the word is scaled to an x-height of 1000)
    gap = V_GAP_RATIO * xh
    w = x1 - x0  # the word is narrower than the mark, so the mark sets the width
    mx = -x0
    wx = (w - ww) / 2 - wx0 * k
    base = y1 + gap + xh
    bottom = base + wy1 * k
    word_fill = _mix(fill, ground, V_WORD_MIX) if ground else fill
    word_extra = "" if ground else f' fill-opacity="{V_WORD_MIX}"'
    d = mark_path(MAIN, dx=0)
    inner = (f'<path fill="{fill}" fill-rule="evenodd" transform="translate({fmt(mx)} 0)" d="{d}"/>'
             f'<path fill="{word_fill}"{word_extra} transform="translate({fmt(wx)} {fmt(base)}) scale({fmt(k)})" d="{d_word}"/>')
    return wrap((0, y0, w, bottom - y0), inner, scale=4, extra=' role="img" aria-label="pnyx"')


def favicon_svg() -> str:
    """32 x 32, transparent, ink follows prefers-color-scheme inside the file"""
    x0, y0, x1, y1 = mark_box(SMALL)
    dx = (32 - (x1 - x0)) / 2 - x0
    d = mark_path(SMALL, dx=dx)
    style = (f"<style>path{{fill:{INK}}}@media(prefers-color-scheme:dark){{path{{fill:{PAPER}}}}}</style>")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">{style}'
            f'<path fill-rule="evenodd" d="{d}"/></svg>\n')


def small_inner(fill: str, size: float, height_frac: float, bg: str | None, radius: float = 0) -> str:
    """square svg of `size` with the small drawing centred, ink height = height_frac * size"""
    x0, y0, x1, y1 = mark_box(SMALL)
    s = size * height_frac / (y1 - y0)
    tx = size / 2 - s * (x0 + x1) / 2
    ty = size / 2 - s * (y0 + y1) / 2
    r = f'<rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">{r}'
            f'<path fill="{fill}" fill-rule="evenodd" transform="translate({tx} {ty}) scale({s})" '
            f'd="{mark_path(SMALL)}"/></svg>')


def tile_svg(size: int, fill: str, bg: str, height_frac: float) -> str:
    """square tile with the MAIN mark centred (apple touch, pwa icons, avatar)"""
    x0, y0, x1, y1 = mark_box(MAIN)
    s = size * height_frac / (y1 - y0)
    tx = size / 2 - s * (x0 + x1) / 2
    ty = size / 2 - s * (y0 + y1) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
            f'<rect width="{size}" height="{size}" fill="{bg}"/>'
            f'<path fill="{fill}" fill-rule="evenodd" transform="translate({fmt(tx)} {fmt(ty)}) scale({fmt(s)})" '
            f'd="{mark_path(MAIN)}"/></svg>')


# ---- rasterising (Playwright Chromium) -------------------------------------------
class Raster:
    def __init__(self):
        from playwright.sync_api import sync_playwright

        self._pw = sync_playwright().start()
        try:
            self._browser = self._pw.chromium.launch()
        except Exception:  # Python and Node Playwright builds can differ: use any installed Chromium
            cache = Path.home() / "Library/Caches/ms-playwright"
            found = sorted(cache.glob("chromium_headless_shell-*/*/chrome-headless-shell")) or sorted(
                cache.glob("chromium-*/*/Chromium.app/Contents/MacOS/Chromium"))
            exe = os.environ.get("PNYX_CHROMIUM") or (str(found[-1]) if found else None)
            self._browser = self._pw.chromium.launch(executable_path=exe)
        self._tmp = Path(tempfile.mkdtemp(prefix="pnyx-logo-"))

    def close(self):
        self._browser.close()
        self._pw.stop()

    def png(self, html: str, w: int, h: int, transparent: bool = False) -> Image.Image:
        page = self._browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        f = self._tmp / "page.html"
        f.write_text(html)
        page.goto(f.as_uri())
        page.evaluate("document.fonts.ready")
        data = page.screenshot(omit_background=transparent)
        page.close()
        return Image.open(io.BytesIO(data)).convert("RGBA")

    def svg(self, svg: str, w: int, h: int, transparent: bool = False) -> Image.Image:
        body = svg.replace("<svg ", f'<svg style="display:block;width:{w}px;height:{h}px" ', 1)
        return self.png(f"<!doctype html><body style='margin:0;background:none'>{body}", w, h, transparent)


def write_ico(path: Path, images: list[Image.Image]) -> None:
    blobs = []
    for im in images:
        b = io.BytesIO()
        im.save(b, "PNG")
        blobs.append((im.width, b.getvalue()))
    head = struct.pack("<HHH", 0, 1, len(blobs))
    offset = 6 + 16 * len(blobs)
    entries, data = b"", b""
    for w, blob in blobs:
        entries += struct.pack("<BBBBHHII", w % 256, w % 256, 0, 0, 1, 32, len(blob), offset + len(data))
        data += blob
    path.write_bytes(head + entries + data)


def social_html(bg: str, fg: str, muted: str) -> str:
    x0, y0, x1, y1 = mark_box(MAIN)
    svg = lockup_h(fg).replace('width="', 'data-w="', 1).replace('height="', 'data-h="', 1)
    svg = svg.replace("<svg ", '<svg style="width:560px;display:block" ', 1)
    font_url = FONT.resolve().as_uri()
    return f"""<!doctype html><meta charset=utf-8><style>
@font-face{{font-family:NR;src:url("{font_url}");font-weight:200 800}}
html,body{{margin:0;width:1280px;height:640px;background:{bg};color:{fg}}}
.c{{position:absolute;left:112px;top:0;height:640px;display:flex;flex-direction:column;justify-content:center}}
.t{{font-family:NR;font-variation-settings:'opsz' 36;font-weight:400;font-size:38px;margin-top:56px;color:{fg};letter-spacing:.005em}}
.p{{position:absolute;left:112px;bottom:52px;font-family:NR;font-variation-settings:'opsz' 18;font-size:22px;color:{muted}}}
</style><div class=c>{svg}<div class=t>{TAGLINE}</div></div><div class=p>{PRONOUNCE}</div>"""


def build(out: Path = HERE) -> dict[str, Image.Image]:
    files = {
        "mark-dark.svg": mark_svg(PAPER),
        "mark-light.svg": mark_svg(INK),
        "mark-currentcolor.svg": mark_svg("currentColor"),
        "logo-dark.svg": lockup_h(PAPER),
        "logo-light.svg": lockup_h(INK),
        "logo-currentcolor.svg": lockup_h("currentColor"),
        "logo-stacked-dark.svg": lockup_v(PAPER, "#0d1117"),
        "logo-stacked-light.svg": lockup_v(INK, "#ffffff"),
        "favicon.svg": favicon_svg(),
    }
    for name, text in files.items():
        (out / name).write_text(text)
    # the README and the repo root refer to these three names
    for root_name, source in (("logo.svg", "logo-light.svg"), ("logo-light.svg", "logo-light.svg"),
                              ("logo-dark.svg", "logo-dark.svg")):
        (out.parent / root_name).write_text(files[source])

    r = Raster()
    try:
        # opaque icons use the main mark on the near-black or off-white ground
        for name, size, fill, bg, frac in [
            ("apple-touch-icon.png", 180, PAPER, INK, 0.58),
            ("apple-touch-icon-light.png", 180, INK, PAPER, 0.58),
            ("icon-192.png", 192, PAPER, INK, 0.60),
            ("icon-512.png", 512, PAPER, INK, 0.60),
            ("maskable-512.png", 512, PAPER, INK, 0.50),  # inside the 80 percent safe circle
            ("avatar-512.png", 512, PAPER, INK, 0.58),
        ]:
            r.svg(tile_svg(size, fill, bg, frac), size, size).convert("RGB").save(out / name, optimize=True)
        # ico: small drawing, dark ink on an off-white tile so it reads on any tab colour
        ico = [r.svg(small_inner(INK, s, 0.80, PAPER, radius=round(s * 0.18)), s, s, transparent=True)
               for s in (16, 32, 48)]
        write_ico(out / "favicon.ico", ico)
        for name, bg, fg, muted in [("social-preview.png", INK, PAPER, "#a3a3a3"),
                                    ("social-preview-light.png", PAPER, INK, "#5c5c5c")]:
            r.png(social_html(bg, fg, muted), 1280, 640).convert("RGB").save(out / name, optimize=True)
    finally:
        r.close()
    return {}


if __name__ == "__main__":
    build()
    if "--sheet" in sys.argv:
        from sheet import make_sheet  # optional helper, not shipped

        make_sheet(HERE, Path(sys.argv[sys.argv.index("--sheet") + 1]))
    print("pnyx logo set written to", HERE)
