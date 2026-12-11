#!/usr/bin/env python3
"""Generate procedural background pictures for a pnyx deck, in a palette you choose.

Needs only Pillow. Reads a JSON spec and writes one JPEG per entry:

    python3 tools/make-backgrounds.py backgrounds.json assets --width 1920 --quality 70

The spec maps a file name to a recipe:

    {
      "dawn":   { "kind": "rays",  "colors": ["#F6D7A8", "#E9A66B", "#FFF3DF"], "seed": 3 },
      "city":   { "kind": "skyline", "colors": ["#F2C9A0", "#C98F8A", "#8E7A9B", "#5E5578", "#2F2B3F", "#FFE2A8"], "seed": 7 },
      "fields": { "kind": "grid", "colors": ["#C9B88B", "#A8B36A", "#8E9F58", "#C27B3C"], "cols": 14, "rows": 8 }
    }

Kinds and what `colors` mean (list order matters, extra colours are reused in turn):

    mesh     soft overlapping colour clouds.   [base, cloud, cloud, ...]
    hills    sky and layered hills.            [sky top, sky bottom, hill far, ..., hill near]   lines: true draws terrace lines
    skyline  sky and three rows of buildings.  [sky top, sky bottom, far, middle, near, window]
    grid     an aerial view of fields.         [ground, field, field, ...]   cols, rows, angle, stripes: true
    mist     a gradient with drifting mist.    [top, bottom, mist]
    rays     a low sun with rays.              [sky top, sky bottom, ray, glow]   x, y: sun position from 0 to 1
    bokeh    out-of-focus discs.               [top, bottom, disc, disc, ...]   count
    waves    sky over layered water.           [sky top, sky bottom, water, water, ...]
    paper    a flat colour with fibres.        [paper, edge]

Every recipe also takes `grain` (0 to 1, default 0.05) and `seed`. Keep the files small: the default
size is 1920 pixels wide, the width of the stage, at quality 70, which is about 15 to 200 KB per picture.
"""
import argparse
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter


def rgb(value):
    value = value.lstrip('#')
    if len(value) == 3:
        value = ''.join(ch * 2 for ch in value)
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def vertical(w, h, top, bottom):
    ramp = Image.linear_gradient('L').resize((w, h))
    return Image.composite(Image.new('RGB', (w, h), rgb(bottom)), Image.new('RGB', (w, h), rgb(top)), ramp)


def cloud(img, cx, cy, radius, color, alpha):
    size = max(2, int(radius * 2))
    mask = Image.radial_gradient('L').resize((size, size))
    # The gradient reaches white only in the corners, so scale it to reach white at the edge.
    mask = mask.point(lambda v: int(max(0, 255 - v * 1.4142) * alpha))
    img.paste(Image.new('RGB', (size, size), rgb(color)), (int(cx - radius), int(cy - radius)), mask)


def ridge(rnd, w, base, amp, n=3):
    waves = [(rnd.uniform(.6, 1.6) * (i + 1), rnd.uniform(0, 6.28), amp / (i + 1)) for i in range(n)]
    return [(x, base + sum(a * math.sin(x / w * 6.283 * f + p) for f, p, a in waves)) for x in range(0, w + 8, 8)]


def mesh(img, rnd, c, o):
    w, h = img.size
    img.paste(Image.new('RGB', img.size, rgb(c[0])))
    for i in range(o.get('blobs', 6)):
        cloud(img, rnd.uniform(0, w), rnd.uniform(0, h), (.35 + rnd.random() * .45) * max(w, h), c[1 + i % max(1, len(c) - 1)], .85)


def hills(img, rnd, c, o):
    w, h = img.size
    img.paste(vertical(w, h, c[0], c[1]))
    d = ImageDraw.Draw(img, 'RGBA')
    layers = c[2:] or [c[1]]
    for i, color in enumerate(layers):
        base = h * (.42 + .5 * i / len(layers))
        pts = ridge(rnd, w, base, h * .09 / (i + 1))
        d.polygon(pts + [(w, h), (0, h)], fill=rgb(color))
        if o.get('lines'):
            for k in range(1, 7):
                shifted = [(x, y + k * h * .016) for x, y in pts]
                d.line(shifted, fill=(255, 255, 255, 26), width=max(1, w // 800))


def skyline(img, rnd, c, o):
    w, h = img.size
    img.paste(vertical(w, h, c[0], c[1]))
    d = ImageDraw.Draw(img, 'RGBA')
    for layer, (color, top) in enumerate(((c[2], .35), (c[3], .5), (c[4], .66))):
        x = -rnd.randint(0, 40)
        while x < w:
            bw = int(w * rnd.uniform(.03, .08))
            bh = int(h * rnd.uniform(.12, top))
            d.rectangle([x, h - bh, x + bw, h], fill=rgb(color))
            if layer and len(c) > 5:
                for wy in range(h - bh + 12, h - 8, 22):
                    for wx in range(x + 8, x + bw - 8, 18):
                        if rnd.random() < .3:
                            d.rectangle([wx, wy, wx + 5, wy + 8], fill=rgb(c[5]) + (150,))
            x += bw + rnd.randint(0, 6)


def grid(img, rnd, c, o):
    w, h = img.size
    img.paste(Image.new('RGB', img.size, rgb(c[0])))
    big = Image.new('RGB', (int(w * 1.4), int(h * 1.4)), rgb(c[0]))
    d = ImageDraw.Draw(big)
    cols, rows, gap = o.get('cols', 14), o.get('rows', 8), .12
    cw, ch = big.width / cols, big.height / rows
    for r in range(rows):
        for q in range(cols):
            x0, y0 = q * cw + cw * gap / 2, r * ch + ch * gap / 2
            x1, y1 = (q + 1) * cw - cw * gap / 2, (r + 1) * ch - ch * gap / 2
            color = rgb(c[1 + rnd.randrange(max(1, len(c) - 1))])
            d.rectangle([x0, y0, x1, y1], fill=color)
            if o.get('stripes'):
                shade = tuple(int(v * .86) for v in color)
                for s in range(int(y0) + 6, int(y1), 10):
                    d.line([(x0, s), (x1, s)], fill=shade, width=2)
    big = big.rotate(o.get('angle', -4), resample=Image.BICUBIC, expand=False)
    left, top = (big.width - w) // 2, (big.height - h) // 2
    img.paste(big.crop((left, top, left + w, top + h)))


def mist(img, rnd, c, o):
    w, h = img.size
    img.paste(vertical(w, h, c[0], c[1]))
    for _ in range(9):
        cloud(img, rnd.uniform(0, w), h * rnd.uniform(.25, .9), w * rnd.uniform(.16, .34), c[2], .4)


def rays(img, rnd, c, o):
    w, h = img.size
    img.paste(vertical(w, h, c[0], c[1]))
    ox, oy = o.get('x', .7) * w, o.get('y', .4) * h
    d = ImageDraw.Draw(img, 'RGBA')
    n = 18
    for i in range(n):
        a = i / n * 6.283 + rnd.uniform(-.05, .05)
        span = 6.283 / n * .35
        pts = [(ox, oy)] + [(ox + math.cos(a + s) * w * 2, oy + math.sin(a + s) * w * 2) for s in (-span, span)]
        d.polygon(pts, fill=rgb(c[2]) + (34,))
    cloud(img, ox, oy, w * .32, c[3], .85)


def bokeh(img, rnd, c, o):
    w, h = img.size
    img.paste(vertical(w, h, c[0], c[1]))
    palette = c[2:] or [c[1]]
    for i in range(o.get('count', 60)):
        cloud(img, rnd.uniform(0, w), rnd.uniform(0, h), w * rnd.uniform(.015, .06), palette[i % len(palette)], rnd.uniform(.25, .7))


def waves(img, rnd, c, o):
    w, h = img.size
    horizon = int(h * .46)
    img.paste(vertical(w, horizon, c[0], c[1]), (0, 0))
    d = ImageDraw.Draw(img, 'RGBA')
    water = c[2:] or [c[1]]
    d.rectangle([0, horizon, w, h], fill=rgb(water[0]))
    n = 7
    for k in range(n):
        y0 = horizon + (h - horizon) * k / n
        amp = (h - horizon) / n * (.15 + .5 * k / n)
        pts = [(x, y0 + amp * math.sin(x / w * 6.283 * (3 + k) + k)) for x in range(0, w + 8, 8)]
        d.polygon(pts + [(w, h), (0, h)], fill=rgb(water[k % len(water)]) + (210,))


def paper(img, rnd, c, o):
    w, h = img.size
    img.paste(Image.new('RGB', img.size, rgb(c[0])))
    edge = Image.new('RGB', img.size, rgb(c[1] if len(c) > 1 else c[0]))
    mask = Image.radial_gradient('L').resize(img.size).point(lambda v: int(min(255, v * 1.4142) * .45))
    img.paste(Image.composite(edge, img, mask))
    d = ImageDraw.Draw(img, 'RGBA')
    for _ in range(300):
        x, y = rnd.uniform(0, w), rnd.uniform(0, h)
        d.line([(x, y), (x + rnd.uniform(-30, 30), y + rnd.uniform(-6, 6))], fill=(0, 0, 0, 10), width=1)


KINDS = {'mesh': mesh, 'hills': hills, 'skyline': skyline, 'grid': grid, 'mist': mist, 'rays': rays,
         'bokeh': bokeh, 'waves': waves, 'paper': paper}


def render(recipe, width, height):
    kind = recipe.get('kind')
    if kind not in KINDS:
        raise SystemExit(f'unknown kind "{kind}", use one of: {", ".join(KINDS)}')
    rnd = random.Random(recipe.get('seed', 1))
    img = Image.new('RGB', (width, height))
    KINDS[kind](img, rnd, recipe['colors'], recipe)
    img = img.filter(ImageFilter.GaussianBlur(recipe.get('blur', 0))) if recipe.get('blur') else img
    grain = recipe.get('grain', .05)
    if grain:
        noise = Image.effect_noise((width, height), 64).convert('RGB')
        img = Image.blend(img, noise, grain * .18)
    return img


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('spec', help='JSON file: name -> recipe')
    parser.add_argument('out', help='folder for the JPEG files')
    parser.add_argument('--width', type=int, default=1920)
    parser.add_argument('--quality', type=int, default=70)
    args = parser.parse_args()
    with open(args.spec, encoding='utf-8') as handle:
        spec = json.load(handle)
    os.makedirs(args.out, exist_ok=True)
    height = args.width * 9 // 16
    total = 0
    for name, recipe in spec.items():
        path = os.path.join(args.out, f'{name}.jpg')
        render(recipe, args.width, height).save(path, 'JPEG', quality=args.quality, optimize=True, progressive=True)
        size = os.path.getsize(path)
        total += size
        print(f'{path}  {size // 1024} KB')
    print(f'{len(spec)} pictures, {total // 1024} KB in total')


if __name__ == '__main__':
    sys.exit(main())
