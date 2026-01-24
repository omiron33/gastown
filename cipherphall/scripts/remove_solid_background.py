#!/usr/bin/env python3
"""
Remove a solid background color by converting it to alpha.

Strategy:
- Sample the average color from the four corners (small squares).
- Treat that as the background color.
- Any pixel within tolerance of that color becomes transparent.
- Feather blends edge pixels for smoother cutout.
"""

from __future__ import annotations

import argparse
import math
from pathlib import Path
from typing import Tuple

from PIL import Image


def _sample_corner(img: Image.Image, x0: int, y0: int, size: int) -> Tuple[float, float, float]:
    crop = img.crop((x0, y0, x0 + size, y0 + size))
    pixels = list(crop.getdata())
    if not pixels:
        return (255.0, 255.0, 255.0)
    r = sum(p[0] for p in pixels) / len(pixels)
    g = sum(p[1] for p in pixels) / len(pixels)
    b = sum(p[2] for p in pixels) / len(pixels)
    return (r, g, b)


def _background_color(img: Image.Image, sample: int) -> Tuple[float, float, float]:
    w, h = img.size
    s = max(1, min(sample, w, h))
    corners = [
        _sample_corner(img, 0, 0, s),
        _sample_corner(img, w - s, 0, s),
        _sample_corner(img, 0, h - s, s),
        _sample_corner(img, w - s, h - s, s),
    ]
    r = sum(c[0] for c in corners) / 4.0
    g = sum(c[1] for c in corners) / 4.0
    b = sum(c[2] for c in corners) / 4.0
    return (r, g, b)


def _distance(c1: Tuple[float, float, float], c2: Tuple[float, float, float]) -> float:
    return max(abs(c1[0] - c2[0]), abs(c1[1] - c2[1]), abs(c1[2] - c2[2]))


def main() -> None:
    parser = argparse.ArgumentParser(description="Remove a solid background color from an image.")
    parser.add_argument("--input", required=True, help="Input image path.")
    parser.add_argument("--output", required=True, help="Output image path (PNG).")
    parser.add_argument("--tolerance", type=float, default=10.0, help="Color tolerance (0-255).")
    parser.add_argument("--feather", type=float, default=12.0, help="Feather distance for soft edges.")
    parser.add_argument("--sample", type=int, default=12, help="Corner sample size in pixels.")
    args = parser.parse_args()

    src = Path(args.input)
    dst = Path(args.output)
    if not src.exists():
        raise FileNotFoundError(src)

    img = Image.open(src).convert("RGBA")
    bg = _background_color(img, args.sample)

    pixels = list(img.getdata())
    new_pixels = []
    tol = max(0.0, args.tolerance)
    feather = max(0.0, args.feather)
    for r, g, b, a in pixels:
        dist = _distance((r, g, b), bg)
        if dist <= tol:
            alpha = 0
        elif feather <= 0:
            alpha = a
        else:
            if dist >= tol + feather:
                alpha = a
            else:
                t = (dist - tol) / feather
                alpha = int(round(a * t))
        new_pixels.append((r, g, b, alpha))

    img.putdata(new_pixels)
    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "PNG")
    print(f"saved {dst}")


if __name__ == "__main__":
    main()
