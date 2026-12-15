#!/usr/bin/env python3
"""Generates SNAPPIO brand icons (app icon, Android adaptive layers, splash mark).

Original artwork generated procedurally with Pillow. Usage:
  python3 scripts/generate-icons.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "images")
S = 2048  # supersampled working size (output 1024)
SC = S / 1024.0


def P(x, y):
    return (x * SC, y * SC)


def gradient(size, top_left, bottom_right):
    img = Image.new("RGB", (size, size), top_left)
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2.0 * (size - 1))
            r = int(top_left[0] + (bottom_right[0] - top_left[0]) * t)
            g = int(top_left[1] + (bottom_right[1] - top_left[1]) * t)
            b = int(top_left[2] + (bottom_right[2] - top_left[2]) * t)
            px[x, y] = (r, g, b)
    return img.convert("RGBA")


def soft_circle(layer, center, radius, color, blur):
    d = ImageDraw.Draw(layer)
    cx, cy = center
    d.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=color)
    return layer.filter(ImageFilter.GaussianBlur(blur))


def rounded_polygon(draw, pts, radius, fill):
    """Fills a polygon and rounds its corners by stamping circles at vertices."""
    draw.polygon(pts, fill=fill)
    for (x, y) in pts:
        draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=fill)


def draw_mark(size, background=True, mono=False):
    """Draws the SNAPPIO mark: a cute isometric coral block snapping onto a tile."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sc = size / 1024.0

    def p(x, y):
        return (x * sc, y * sc)

    if background:
        bg = gradient(size, (255, 228, 204), (206, 188, 255)).convert("RGBA")
        glow1 = soft_circle(Image.new("RGBA", (size, size), (0, 0, 0, 0)), p(250, 230), 260 * sc, (255, 255, 255, 120), 90 * sc)
        glow2 = soft_circle(Image.new("RGBA", (size, size), (0, 0, 0, 0)), p(820, 800), 300 * sc, (255, 170, 140, 110), 110 * sc)
        img = Image.alpha_composite(img, bg)
        img = Image.alpha_composite(img, glow1)
        img = Image.alpha_composite(img, glow2)

    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # target tile (rounded square) with soft shadow
    if not mono:
        shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.rounded_rectangle([p(232, 560), p(792, 900)], radius=90 * sc, fill=(90, 60, 130, 70))
        shadow = shadow.filter(ImageFilter.GaussianBlur(26 * sc))
        img = Image.alpha_composite(img, shadow)

    tile_col = (255, 255, 255, 235) if not mono else (255, 255, 255, 255)
    d.rounded_rectangle([p(220, 530), p(804, 872)], radius=92 * sc, fill=tile_col)
    # inner dashed ring on the tile
    ring_col = (185, 170, 235, 235) if not mono else (0, 0, 0, 0)
    if not mono:
        cx, cy = p(512, 700)
        rx, ry = 150 * sc, 68 * sc
        for k in range(12):
            a0 = k * 30 + 4
            a1 = k * 30 + 24
            seg = []
            for a in range(a0, a1 + 1, 4):
                rad = math.radians(a)
                seg.append((cx + rx * math.cos(rad), cy + ry * math.sin(rad)))
            d.line(seg, fill=ring_col, width=int(15 * sc), joint="curve")

    # cube geometry (isometric), base rests on tile center
    top = p(512, 218)
    right = p(776, 356)
    center = p(512, 548)
    left = p(248, 356)
    low_right = p(776, 640)
    low_center = p(512, 760)
    low_left = p(248, 640)

    c_top = (255, 178, 140, 255)
    c_left = (255, 142, 108, 255)
    c_right = (238, 96, 74, 255)
    if mono:
        c_top = c_left = c_right = (255, 255, 255, 255)

    # shadow under cube on tile
    if not mono:
        sh = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse([p(300, 690), p(724, 800)], fill=(70, 40, 110, 70))
        sh = sh.filter(ImageFilter.GaussianBlur(18 * sc))
        img = Image.alpha_composite(img, sh)

    r = 10 * sc
    if not mono:
        rounded_polygon(d, [left, low_left, low_center, center], r, c_left)
        rounded_polygon(d, [center, low_center, low_right, right], r, c_right)
        rounded_polygon(d, [top, right, center, left], r, c_top)
    else:
        rounded_polygon(d, [top, right, low_right, low_center, low_left, left], r, c_top)

    if not mono:
        # top-face soft highlight
        d.ellipse([p(360, 300), p(520, 380)], fill=(255, 220, 196, 120))
        # little white sparkle top-right
        sx, sy, sr = 800, 240, 46
        star = []
        for k in range(8):
            ang = math.radians(k * 45 - 90)
            rad = sr * sc if k % 2 == 0 else sr * sc * 0.32
            star.append((sx * sc + rad * math.cos(ang), sy * sc + rad * math.sin(ang)))
        d.polygon(star, fill=(255, 255, 255, 245))
        # small accent dot
        d.ellipse([p(190, 250), p(256, 316)], fill=(255, 214, 102, 255))
        d.ellipse([p(786, 760), p(836, 810)], fill=(255, 214, 102, 255))

    img = Image.alpha_composite(img, layer)
    return img.resize((1024, 1024), Image.LANCZOS)


def main():
    os.makedirs(IMG, exist_ok=True)
    icon = draw_mark(S, background=True)
    icon.resize((1024, 1024), Image.LANCZOS).save(os.path.join(IMG, "icon.png"))

    fg = draw_mark(S, background=False)
    # adaptive foreground: scale mark to ~72% and center (inside 66% safe zone visually)
    canvas = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    scaled = fg.resize((820, 820), Image.LANCZOS)
    canvas.alpha_composite(scaled, (102, 110))
    canvas.save(os.path.join(IMG, "android-icon-foreground.png"))

    bg = gradient(S, (255, 228, 204), (206, 188, 255)).resize((1024, 1024), Image.LANCZOS)
    bg.save(os.path.join(IMG, "android-icon-background.png"))

    mono = draw_mark(S, background=False, mono=True)
    mcan = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    mono_s = mono.resize((700, 700), Image.LANCZOS)
    mcan.alpha_composite(mono_s, (162, 162))
    mcan.save(os.path.join(IMG, "android-icon-monochrome.png"))

    # splash mark: tight-cropped brand mark on a transparent 512 canvas so the
    # native launch screen shows the cube large instead of lost in padding.
    mark = draw_mark(S, background=False)
    bbox = mark.split()[-1].getbbox() or (0, 0, S, S)
    pad = int((bbox[2] - bbox[0]) * 0.04)
    cropped = mark.crop(
        (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(S, bbox[2] + pad), min(S, bbox[3] + pad))
    )
    target = int(1024 * 0.8)
    cw, ch = cropped.size
    ratio = min(target / cw, target / ch)
    cropped = cropped.resize((int(cw * ratio), int(ch * ratio)), Image.LANCZOS)
    splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    splash.alpha_composite(cropped, ((1024 - cropped.width) // 2, (1024 - cropped.height) // 2))
    splash.resize((512, 512), Image.LANCZOS).save(os.path.join(IMG, "splash-icon.png"))
    print("Icons written to", IMG)


if __name__ == "__main__":
    main()
