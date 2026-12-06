# SPDX-FileCopyrightText: 2026 Lukas Stoll
# SPDX-License-Identifier: MIT
"""Check the recorded frames pixel by pixel, then write the animated WebP and the static PNG.

Pillow only, run with `python3 -I`. Called by scripts/record-agent-demo.ts.

usage: assemble_demo.py MANIFEST OUT_WEBP OUT_PNG [--lossy QUALITY]

The checks fail the run:
- every frame has the size of the first one,
- no pixel differs from the first frame outside the box of the manifest (the margin around the scene),
- the last frame equals the first one, so the loop has no seam,
- the written file is within the size budget and plays as long as the recording.
A rejected recording leaves no output file behind.
"""

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops

Box = tuple[int, int, int, int]


class CheckError(Exception):
    """A recording that must not be published."""


def load(manifest: Path) -> tuple[dict, list[Image.Image]]:
    data = json.loads(manifest.read_text(encoding="utf-8"))
    frames = [Image.open(manifest.parent / entry["file"]).convert("RGB") for entry in data["frames"]]
    if not frames:
        raise CheckError("no frames")
    return data, frames


def changed_box(first: Image.Image, frame: Image.Image) -> Box | None:
    return ImageChops.difference(first, frame).getbbox()


def check_frames(frames: list[Image.Image], union: Box) -> None:
    first = frames[0]
    for index, frame in enumerate(frames):
        if frame.size != first.size:
            raise CheckError(f"frame {index} is {frame.size}, the first frame is {first.size}")
        box = changed_box(first, frame)
        if box is None:
            continue
        if box[0] < union[0] or box[1] < union[1] or box[2] > union[2] or box[3] > union[3]:
            raise CheckError(f"frame {index} changes pixels in {box}, outside the allowed box {union}")
    if changed_box(first, frames[-1]) is not None:
        raise CheckError("the last frame differs from the first one: the loop would jump")


def holds(data: dict) -> list[int]:
    times = [entry["at"] for entry in data["frames"]] + [data["durationMs"]]
    return [times[index + 1] - times[index] for index in range(len(data["frames"]))]


def merge_repeats(frames: list[Image.Image], durations: list[int]) -> tuple[list[Image.Image], list[int]]:
    """Frames that equal their predecessor become one longer frame."""
    images: list[Image.Image] = []
    merged: list[int] = []
    for frame, hold in zip(frames, durations):
        if images and changed_box(images[-1], frame) is None:
            merged[-1] += hold
        else:
            images.append(frame)
            merged.append(hold)
    return images, merged


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("manifest", type=Path)
    parser.add_argument("webp", type=Path)
    parser.add_argument("png", type=Path)
    parser.add_argument("--lossy", type=int, default=80)
    args = parser.parse_args()

    try:
        data, frames = load(args.manifest)
        check_frames(frames, tuple(data["union"]))
        # The last frame is the first one again: it closes the loop and is not published.
        durations = holds(data)[:-1]
        images, merged = merge_repeats(frames[:-1], durations)
        images[0].save(
            args.webp, format="WEBP", save_all=True, append_images=images[1:], duration=merged, loop=0,
            method=6, minimize_size=True, quality=args.lossy,
        )
        with Image.open(args.webp) as written:
            if written.size != images[0].size:
                raise CheckError(f"{args.webp.name}: frames of {written.size}, expected {images[0].size}")
            total = 0
            for index in range(written.n_frames):
                written.seek(index)
                written.load()
                total += int(written.info.get("duration", 0))
            if total != sum(merged):
                raise CheckError(f"{args.webp.name}: plays {total} ms, the recording is {sum(merged)} ms")
        poster = Image.open(args.manifest.parent / data["poster"]).convert("RGB")
        if poster.size != images[0].size:
            raise CheckError("the poster has another size than the frames")
        poster.save(args.png, format="PNG", optimize=True)
        kb = args.webp.stat().st_size / 1024
        if kb > data["budgetKb"]:
            raise CheckError(f"{args.webp.name} is {kb:.0f} KB, the budget is {data['budgetKb']} KB")
    except CheckError as error:
        args.webp.unlink(missing_ok=True)
        args.png.unlink(missing_ok=True)
        print(f"recording rejected: {error}", file=sys.stderr)
        return 1

    width, height = images[0].size
    log = (
        f"{args.webp.name}: {len(frames) - 1} recorded frames, {len(images)} distinct, {width}x{height}px, "
        f"{sum(merged)} ms, {kb:.0f} KB. Pixels change only inside {tuple(data['union'])}. "
        f"Last frame equals the first. {args.png.name}: {args.png.stat().st_size / 1024:.0f} KB."
    )
    print(json.dumps({"width": width, "height": height, "frames": len(images), "kb": round(kb), "log": log}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
