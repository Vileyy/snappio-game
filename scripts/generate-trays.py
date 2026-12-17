#!/usr/bin/env python3
"""Generate subtle seamless tray textures for every level theme.

Reads palette values from src/game/levels/themes.ts and writes
assets/trays/<theme>-frame.png and <theme>-insert.png (CC0, generated here).
Run from the repo root: python3 scripts/generate-trays.py
"""

from __future__ import annotations

import math
import random
import re
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
THEMES_FILE = ROOT / "src" / "game" / "levels" / "themes.ts"
OUT_DIR = ROOT / "assets" / "trays"
SIZE = 160

# Frame material per theme: wood grain, painted paper or brushed metal.
MATERIAL = {
    "study": "wood",
    "bedroom": "paint",
    "kitchen": "wood",
    "bathroom": "paint",
    "beauty": "paint",
    "travel": "wood",
    "workspace": "metal",
    "living": "wood",
    "toys": "paint",
    "picnic": "paint",
    "garage": "metal",
    "studio": "paint",
    "cafe": "wood",
    "music": "paint",
    "market": "wood",
    "science": "metal",
    "camping": "wood",
    "beach": "paint",
    "cabin": "wood",
    "arcade": "metal",
    "library": "wood",
    "garden": "wood",
    "pantry": "paint",
}

THEME_RE = re.compile(r"^\s{2}(\w+): \{", re.M)
COLOR_RE = re.compile(r"^\s{4}(\w+): '(#[0-9A-Fa-f]{6})',", re.M)


def parse_themes(text: str) -> dict[str, dict[str, str]]:
    themes: dict[str, dict[str, str]] = {}
    matches = list(THEME_RE.finditer(text))
    for i, match in enumerate(matches):
        block = text[match.end() : matches[i + 1].start() if i + 1 < len(matches) else len(text)]
        themes[match.group(1)] = {k: v for k, v in COLOR_RE.findall(block)}
    return themes


def rgb(hex_color: str) -> tuple[int, int, int]:
    value = hex_color.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def shade(color: tuple[int, int, int], amount: int) -> tuple[int, int, int]:
    return tuple(max(0, min(255, c + amount)) for c in color)


def grain(draw: ImageDraw.ImageDraw, base: tuple[int, int, int], rand: random.Random) -> None:
    """Seamless horizontal wood grain: sine paths repeat over the tile width."""
    for _ in range(14):
        y0 = rand.uniform(0, SIZE)
        amp = rand.uniform(1.0, 3.2)
        cycles = rand.randint(1, 3)
        phase = rand.uniform(0, math.tau)
        dark = rand.random() < 0.6
        color = shade(base, -18 if dark else 20)
        points = [
            (
                x,
                (y0 + math.sin((x / SIZE) * math.tau * cycles + phase) * amp) % SIZE,
            )
            for x in range(0, SIZE + 1, 4)
        ]
        draw.line(points, fill=(*color, rand.randint(10, 24)), width=rand.choice((1, 1, 2)))


def brushed(draw: ImageDraw.ImageDraw, base: tuple[int, int, int], rand: random.Random) -> None:
    for _ in range(26):
        y = rand.uniform(0, SIZE)
        color = shade(base, rand.choice((-16, -10, 12, 18)))
        draw.line([(0, y), (SIZE, y)], fill=(*color, rand.randint(8, 18)), width=1)


def paint(draw: ImageDraw.ImageDraw, base: tuple[int, int, int], rand: random.Random) -> None:
    for _ in range(10):
        x = rand.uniform(0, SIZE)
        y = rand.uniform(0, SIZE)
        length = rand.uniform(18, 60)
        color = shade(base, rand.choice((-14, 16)))
        draw.line(
            [(x, y), (x + length, y + rand.uniform(-6, 6))],
            fill=(*color, rand.randint(8, 18)),
            width=rand.randint(1, 3),
        )
    for _ in range(140):
        x = rand.uniform(0, SIZE)
        y = rand.uniform(0, SIZE)
        color = shade(base, rand.choice((-22, 22)))
        draw.point((x, y), fill=(*color, rand.randint(6, 16)))


def speckles(draw: ImageDraw.ImageDraw, color: tuple[int, int, int], rand: random.Random, count: int) -> None:
    for _ in range(count):
        x = rand.uniform(0, SIZE)
        y = rand.uniform(0, SIZE)
        radius = rand.uniform(0.5, 1.6)
        draw.ellipse(
            (x - radius, y - radius, x + radius, y + radius),
            fill=(*color, rand.randint(8, 24)),
        )


def frame_tile(theme_id: str, theme: dict[str, str], rand: random.Random) -> Image.Image:
    base = rgb(theme["frame"])
    image = Image.new("RGBA", (SIZE, SIZE), (*base, 255))
    overlay = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    material = MATERIAL[theme_id]
    if material == "wood":
        grain(draw, base, rand)
    elif material == "metal":
        brushed(draw, base, rand)
    else:
        paint(draw, base, rand)
    speckles(draw, shade(base, -28), rand, 90)
    image.alpha_composite(overlay)
    return image


def insert_tile(theme: dict[str, str], rand: random.Random) -> Image.Image:
    base = rgb(theme["insert"])
    accent = rgb(theme["accent"])
    image = Image.new("RGBA", (SIZE, SIZE), (*base, 255))
    overlay = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    # Fine woven texture keeps the surface tactile without fighting the silhouettes.
    for y in range(0, SIZE, 7):
        draw.line([(0, y), (SIZE, y)], fill=(*shade(base, -16), 12), width=1)
    for x in range(0, SIZE, 9):
        draw.line([(x, 0), (x, SIZE)], fill=(*shade(base, 16), 10), width=1)
    speckles(draw, accent, rand, 70)
    speckles(draw, shade(base, -30), rand, 120)
    image.alpha_composite(overlay)
    return image


def main() -> None:
    themes = parse_themes(THEMES_FILE.read_text())
    if not themes:
        raise SystemExit("No themes parsed from themes.ts")
    missing = sorted(set(themes) - set(MATERIAL))
    if missing:
        raise SystemExit(f"Missing MATERIAL entries for: {', '.join(missing)}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for theme_id, theme in themes.items():
        rand = random.Random(f"snappio-tray-{theme_id}")
        frame_tile(theme_id, theme, rand).convert("RGB").save(OUT_DIR / f"{theme_id}-frame.png", optimize=True)
        insert_tile(theme, rand).convert("RGB").save(OUT_DIR / f"{theme_id}-insert.png", optimize=True)
    print(f"Generated {len(themes) * 2} tray textures in {OUT_DIR.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
