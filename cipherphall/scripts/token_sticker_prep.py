#!/usr/bin/env python3
"""
Prepare a token sticker image from a standee PNG.

Default behavior:
- Detect the alpha bounding box
- Crop a square focused on the upper portion (face)
- Resize to a square output (default 1024x1024)
- Optionally composite on a solid background
- Optionally emit a hex-masked variant

Examples:
  python3 scripts/token_sticker_prep.py \
    --input assets/standees/neon-medic/albedo_20260120_235911.png \
    --output assets/standees/neon-medic/token_face_neon_medic.png

  python3 scripts/token_sticker_prep.py \
    --input assets/standees/neon-medic/albedo_20260120_235911.png \
    --output assets/standees/neon-medic/token_face_neon_medic.png \
    --hex-output assets/standees/neon-medic/token_face_neon_medic_hex.png \
    --hex-margin -0.002 \
    --hex-rotation 0

  # Mask an existing square sticker without cropping
  python3 scripts/token_sticker_prep.py \
    --input assets/standees/neon-medic/sticker_neon_medic.png \
    --output assets/standees/neon-medic/sticker_neon_medic.png \
    --hex-output assets/standees/neon-medic/sticker_hex_neon_medic.png \
    --no-crop --background none
"""

from __future__ import annotations

import argparse
import math
from pathlib import Path
from typing import Optional, Tuple

from PIL import Image, ImageDraw


def _parse_color(value: Optional[str]) -> Optional[Tuple[int, int, int, int]]:
    if not value:
        return None
    if value.strip().lower() in {"none", "transparent"}:
        return None
    s = value.strip().lstrip("#")
    if len(s) == 6:
        r, g, b = s[0:2], s[2:4], s[4:6]
        return (int(r, 16), int(g, 16), int(b, 16), 255)
    if len(s) == 8:
        r, g, b, a = s[0:2], s[2:4], s[4:6], s[6:8]
        return (int(r, 16), int(g, 16), int(b, 16), int(a, 16))
    raise ValueError(f"Unsupported color format: {value}")


def _square_crop(img: Image.Image, center_x: float, center_y: float, size: int) -> Image.Image:
    half = size / 2
    left = int(center_x - half)
    top = int(center_y - half)
    right = left + size
    bottom = top + size

    # If crop is fully inside, do a normal crop
    if left >= 0 and top >= 0 and right <= img.width and bottom <= img.height:
        return img.crop((left, top, right, bottom))

    # Otherwise, pad with transparency
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    src_left = max(0, left)
    src_top = max(0, top)
    src_right = min(img.width, right)
    src_bottom = min(img.height, bottom)

    dst_left = src_left - left
    dst_top = src_top - top

    region = img.crop((src_left, src_top, src_right, src_bottom))
    out.paste(region, (int(dst_left), int(dst_top)))
    return out


def _hex_mask(size: int, margin: float, rotation_deg: float) -> Image.Image:
    w = h = size
    cx, cy = w / 2, h / 2
    r = (min(w, h) / 2) - (size * margin)
    points = []
    for i in range(6):
        angle_deg = 60 * i + rotation_deg
        angle = math.radians(angle_deg)
        x = cx + r * math.cos(angle)
        y = cy + r * math.sin(angle)
        points.append((x, y))
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return mask


def main() -> None:
    parser = argparse.ArgumentParser(description="Prepare a token sticker image from a standee PNG.")
    parser.add_argument("--input", required=True, help="Source standee PNG (with alpha).")
    parser.add_argument("--output", required=True, help="Output square PNG for sticker mapping.")
    parser.add_argument("--size", type=int, default=1024, help="Output size (square).")
    parser.add_argument("--focus-x", type=float, default=0.5, help="Focus center X within alpha bbox (0-1).")
    parser.add_argument("--focus-y", type=float, default=0.3, help="Focus center Y within alpha bbox (0-1).")
    parser.add_argument("--scale", type=float, default=0.8, help="Crop scale relative to bbox min dimension.")
    parser.add_argument("--background", default="#12141a", help="Background hex color (e.g. #12141a) or 'none'.")
    parser.add_argument("--hex-output", help="Optional output path for hex-masked PNG.")
    parser.add_argument("--hex-margin", type=float, default=-0.002, help="Hex mask margin fraction (0-0.1).")
    parser.add_argument(
        "--hex-rotation",
        type=float,
        default=0.0,
        help="Hex rotation in degrees (0 = flat-top, -30 = pointy-top).",
    )
    parser.add_argument("--no-crop", action="store_true", help="Skip bbox crop; just resize/mask input.")
    args = parser.parse_args()

    src_path = Path(args.input)
    out_path = Path(args.output)
    if not src_path.exists():
        raise FileNotFoundError(src_path)

    img = Image.open(src_path).convert("RGBA")
    if args.no_crop:
        crop = img.resize((args.size, args.size), Image.LANCZOS)
    else:
        alpha = img.split()[-1]
        bbox = alpha.getbbox()
        if bbox is None:
            # Fallback to full image if alpha is empty
            bbox = (0, 0, img.width, img.height)

        x0, y0, x1, y1 = bbox
        bw, bh = x1 - x0, y1 - y0
        size = int(min(bw, bh) * args.scale)
        size = max(size, 16)

        center_x = x0 + bw * args.focus_x
        center_y = y0 + bh * args.focus_y

        crop = _square_crop(img, center_x, center_y, size)
        crop = crop.resize((args.size, args.size), Image.LANCZOS)

    bg_color = _parse_color(args.background)
    if bg_color:
        base = Image.new("RGBA", (args.size, args.size), bg_color)
        base.alpha_composite(crop)
        crop = base

    out_path.parent.mkdir(parents=True, exist_ok=True)
    crop.save(out_path)

    if args.hex_output:
        mask = _hex_mask(args.size, args.hex_margin, args.hex_rotation)
        hex_img = crop.copy()
        hex_img.putalpha(mask)
        hex_path = Path(args.hex_output)
        hex_path.parent.mkdir(parents=True, exist_ok=True)
        hex_img.save(hex_path)

    print(f"saved {out_path}")
    if args.hex_output:
        print(f"saved {args.hex_output}")


if __name__ == "__main__":
    main()
