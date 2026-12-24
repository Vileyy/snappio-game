#!/usr/bin/env python3
"""Generates SNAPPIO's original seasonal Christmas artwork (tree, Santa, snowflake).

Original artwork generated procedurally with Pillow. Usage:
  python3 scripts/generate-seasonal.py
"""
import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "seasonal")
SS = 4  # supersampled working scale

TREE = (47, 154, 116, 255)
TREE_DARK = (31, 122, 90, 255)
TREE_LIGHT = (76, 184, 140, 255)
TRUNK = (176, 122, 82, 255)
TRUNK_DARK = (150, 97, 63, 255)
SNOW = (255, 255, 255, 255)
SNOW_SHADE = (220, 238, 255, 255)
SUN = (255, 201, 77, 255)
SUN_LIGHT = (255, 224, 138, 255)
RED = (211, 47, 47, 255)
CORAL = (255, 122, 92, 255)
SKY = (111, 183, 255, 255)
ROSE = (255, 143, 179, 255)
SKIN = (255, 217, 184, 255)
INK = (59, 42, 74, 255)


def canvas(w, h):
    img = Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def s(v):
    return v * SS


def circle(d, cx, cy, r, fill):
    d.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=fill)


def ellipse(d, cx, cy, rx, ry, fill):
    d.ellipse(
        [s(cx - rx), s(cy - ry), s(cx + rx), s(cy + ry)],
        fill=fill,
    )


def round_line(d, x1, y1, x2, y2, width, fill):
    r = width / 2.0
    d.line(
        [s(x1), s(y1), s(x2), s(y2)],
        fill=fill,
        width=max(1, round(s(width))),
    )
    circle(d, x1, y1, r, fill)
    circle(d, x2, y2, r, fill)


def save(img, name, w, h):
    os.makedirs(OUT, exist_ok=True)
    out = img.resize((w, h), Image.LANCZOS)
    path = os.path.join(OUT, name)
    out.save(path, optimize=True)
    print(f"wrote {os.path.relpath(path, ROOT)} ({os.path.getsize(path)} bytes)")


def tier(d, apex_x, apex_y, base_y, half_w, fill, shade=None):
    """Scalloped rounded pine tier: triangle with fluffy branch bumps."""
    d.polygon(
        [
            [s(apex_x), s(apex_y)],
            [s(apex_x + half_w), s(base_y)],
            [s(apex_x - half_w), s(base_y)],
        ],
        fill=fill,
    )
    circle(d, apex_x, apex_y + 4, 7, fill)
    bumps = 4
    r = half_w / 3.2
    for i in range(bumps):
        t = (i + 0.5) / bumps
        x = apex_x - half_w + (2 * half_w) * t
        circle(d, x, base_y - r + 5, r, fill)
    if shade is not None:
        # soft shaded right-hand slope
        d.polygon(
            [
                [s(apex_x), s(apex_y + 8)],
                [s(apex_x + half_w * 0.78), s(base_y - 2)],
                [s(apex_x + half_w * 0.18), s(base_y - 2)],
            ],
            fill=shade,
        )


def ornament(d, cx, cy, r, fill):
    circle(d, cx, cy, r + 1.4, (255, 255, 255, 235))
    circle(d, cx, cy, r, fill)
    circle(d, cx - r * 0.32, cy - r * 0.32, r * 0.28, (255, 255, 255, 220))


def draw_tree():
    w, h = 128, 160
    img, d = canvas(w, h)

    # soft glow behind the star
    circle(d, 64, 22, 17, (255, 224, 138, 70))

    # trunk
    d.rounded_rectangle(
        [s(52), s(120), s(76), s(150)], radius=s(6), fill=TRUNK
    )
    d.rounded_rectangle(
        [s(64), s(120), s(76), s(150)], radius=s(6), fill=TRUNK_DARK
    )

    # pine tiers, bottom to top
    tier(d, 64, 62, 128, 58, TREE_DARK)
    tier(d, 64, 42, 102, 47, TREE)
    tier(d, 64, 24, 78, 36, TREE_LIGHT)

    # snow resting on branch tips
    for cx, cy, rx, ry in [
        (18, 126, 11, 5),
        (42, 132, 9, 4),
        (85, 132, 9, 4),
        (110, 126, 11, 5),
        (28, 99, 10, 5),
        (64, 104, 9, 4),
        (100, 99, 10, 5),
        (40, 75, 9, 4),
        (88, 75, 9, 4),
    ]:
        ellipse(d, cx, cy, rx, ry, SNOW)
    for cx, cy, rx, ry in [
        (42, 134, 6, 2),
        (85, 134, 6, 2),
        (64, 106, 6, 2),
        (40, 77, 6, 2),
        (88, 77, 6, 2),
    ]:
        ellipse(d, cx, cy, rx, ry, SNOW_SHADE)

    # ornaments
    for cx, cy, r, col in [
        (46, 110, 5.5, RED),
        (82, 112, 5.5, SUN),
        (31, 114, 4.6, SKY),
        (98, 109, 4.6, CORAL),
        (64, 88, 5, ROSE),
        (48, 92, 4.2, SKY),
        (80, 90, 4.2, RED),
    ]:
        ornament(d, cx, cy, r, col)

    # star on top
    star = []
    for i in range(10):
        angle = -math.pi / 2 + i * math.pi / 5
        r = 12.5 if i % 2 == 0 else 5.6
        star.append([s(64 + math.cos(angle) * r), s(18 + math.sin(angle) * r)])
    d.polygon(star, fill=SUN)
    circle(d, 64, 18, 4.2, SUN_LIGHT)

    save(img, "christmas-tree.png", w, h)


def draw_santa():
    w, h = 96, 96
    img, d = canvas(w, h)

    # hat cone (floppy, leaning right)
    d.polygon(
        [
            [s(23), s(40)],
            [s(46), s(9)],
            [s(64), s(13)],
            [s(80), s(28)],
            [s(74), s(42)],
        ],
        fill=RED,
    )
    circle(d, 46, 21, 12, RED)
    circle(d, 68, 22, 10, RED)
    # pom-pom
    circle(d, 82, 28, 10, SNOW_SHADE)
    circle(d, 82, 28, 8.4, SNOW)

    # face
    circle(d, 48, 56, 26, SKIN)
    # rosy cheeks
    circle(d, 33, 61, 5, (255, 173, 156, 190))
    circle(d, 63, 61, 5, (255, 173, 156, 190))
    # eyes
    circle(d, 39, 53, 2.8, INK)
    circle(d, 57, 53, 2.8, INK)
    circle(d, 40, 52, 0.9, SNOW)
    circle(d, 58, 52, 0.9, SNOW)
    # nose
    circle(d, 48, 60, 4.2, (244, 162, 140, 255))

    # beard (fluffy white cloud)
    for cx, cy, r in [
        (30, 63, 11),
        (66, 63, 11),
        (40, 72, 12),
        (56, 72, 12),
        (48, 79, 11),
        (48, 68, 12),
    ]:
        circle(d, cx, cy, r, SNOW_SHADE)
    for cx, cy, r in [
        (30, 62, 10),
        (66, 62, 10),
        (40, 71, 11),
        (56, 71, 11),
        (48, 78, 10),
        (48, 67, 11),
    ]:
        circle(d, cx, cy, r, SNOW)
    # smile
    d.arc(
        [s(42), s(61), s(54), s(69)],
        start=15,
        end=165,
        fill=(214, 110, 103, 255),
        width=round(s(2.2)),
    )

    # hat brim over forehead
    d.rounded_rectangle(
        [s(18), s(34), s(78), s(45)], radius=s(5.5), fill=SNOW_SHADE
    )
    d.rounded_rectangle(
        [s(18), s(32), s(78), s(43)], radius=s(5.5), fill=SNOW
    )

    save(img, "santa.png", w, h)


def draw_snowflake():
    w, h = 64, 64
    img, d = canvas(w, h)
    col = (143, 199, 255, 255)
    cx = cy = 32
    for i in range(6):
        angle = i * math.pi / 3 - math.pi / 2
        ux, uy = math.cos(angle), math.sin(angle)
        # main arm
        round_line(d, cx, cy, cx + ux * 24, cy + uy * 24, 3.6, col)
        # chevron branches
        for frac in (0.52, 0.78):
            bx, by = cx + ux * 24 * frac, cy + uy * 24 * frac
            for side in (-1, 1):
                ba = angle + side * math.pi / 3
                round_line(
                    d,
                    bx,
                    by,
                    bx + math.cos(ba) * 8,
                    by + math.sin(ba) * 8,
                    2.8,
                    col,
                )
    circle(d, cx, cy, 4.2, col)
    save(img, "snowflake.png", w, h)


if __name__ == "__main__":
    draw_tree()
    draw_santa()
    draw_snowflake()
