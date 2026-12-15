"""Colourise Kenney "Generic Items" CC0 PNGs whose original palette is white/silver.

On SNAPPIO's pale pastel themes those low-saturation icons (mug, fork, notepad,
laptop...) blended into the background and looked "missing colour". This keeps the
original PNGs/alpha/shapes and maps only desaturated pixels along a 3-stop palette.
Safe to re-run: already saturated pixels are left untouched.

Usage: python3 scripts/recolor-items.py
"""
from pathlib import Path

from PIL import Image

ITEMS = Path(__file__).resolve().parent.parent / 'assets' / 'items'

# id: (max saturation to touch, dark, main, light)
PALETTES = {
    'mug': (0.15, '#8E2E1E', '#E8654F', '#FFD3C4'),
    'fork': (0.15, '#1D477E', '#3F8BDA', '#D1EAFF'),
    'knife': (0.15, '#4B3594', '#8A6FD6', '#E6DAFF'),
    'blender': (0.06, '#2F6E86', '#73C8E8', '#DDF6FF'),
    'glass': (0.06, '#1D6C90', '#3DA4D6', '#A9E0FA'),
    'laptop': (0.15, '#253A70', '#4F7BD9', '#E6F1FF'),
    'notepad': (0.15, '#9A6514', '#EDAA2F', '#FFD45E'),
    'clipboard': (0.08, '#1F4F87', '#3F8ED6', '#BFE3FF'),
    'cuttingBoard': (0.15, '#1A4F5C', '#3BA8BD', '#C7F2F7'),
    'passport': (0.08, '#702121', '#C94A4A', '#F7B0A8'),
    'syringe': (0.04, '#1E6154', '#4FB8A2', '#D9F5EF'),
    'tote': (0.06, '#8F2F4E', '#E85C88', '#FFB3CB'),
    'wrench': (0.04, '#9A5614', '#F09A3E', '#FFE3B8'),
    'monitor': (0.15, '#1E3F6B', '#3D74BD', '#BFE0FF'),
    'spatula': (0.05, '#35648A', '#6FA8D6', '#D6ECFA'),
}


def hex_rgb(value: str) -> tuple[float, float, float]:
    value = value.lstrip('#')
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t: float) -> tuple[int, int, int]:
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def recolor(value: float, dark, main, light) -> tuple[int, int, int]:
    if value <= 0.32:
        return dark
    if value < 0.85:
        return mix(dark, main, (value - 0.32) / 0.53)
    return mix(main, light, min(1.0, (value - 0.85) / 0.15))


def apply(item_id: str, max_sat: float, dark_hex: str, main_hex: str, light_hex: str) -> int:
    path = ITEMS / f'{item_id}.png'
    image = Image.open(path).convert('RGBA')
    dark, main, light = hex_rgb(dark_hex), hex_rgb(main_hex), hex_rgb(light_hex)
    changed = 0
    out = []
    for r, g, b, a in image.getdata():
        if a == 0:
            out.append((r, g, b, a))
            continue
        mx, mn = max(r, g, b), min(r, g, b)
        sat = 0 if mx == 0 else (mx - mn) / mx
        if sat < max_sat:
            value = mx / 255
            nr, ng, nb = recolor(value, dark, main, light)
            if (nr, ng, nb) != (r, g, b):
                changed += 1
            out.append((nr, ng, nb, a))
        else:
            out.append((r, g, b, a))
    image.putdata(out)
    image.save(path, optimize=True)
    return changed


def main() -> None:
    for item_id, (max_sat, dark, main, light) in PALETTES.items():
        changed = apply(item_id, max_sat, dark, main, light)
        print(f'{item_id}: {changed} pixels recoloured')


if __name__ == '__main__':
    main()
