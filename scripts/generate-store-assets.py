#!/usr/bin/env python3
"""Builds Google Play listing images from the shipped brand art + real screenshots.

Inputs (defaults, override with env):
  SNAPPIO_SHOT_HOME, SNAPPIO_SHOT_LEVELS, SNAPPIO_SHOT_GAME,
  SNAPPIO_SHOT_SETTINGS, SNAPPIO_SHOT_COMPLETE  -> 1080x2424 PNG screenshots

Outputs:
  store/icon-512.png
  store/feature-graphic.png        (1024x500)
  store/screenshots/0X-*.png       (1080x2160, Play's 2:1 max aspect ratio)
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "images")
OUT = os.path.join(ROOT, "store")
SHOTS = os.path.join(OUT, "screenshots")
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"
FONT_TAG = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

SHOT_SOURCES = [
    ("01-home", "SNAPPIO_SHOT_HOME", "/tmp/final-home.png"),
    ("02-levels", "SNAPPIO_SHOT_LEVELS", "/tmp/final-levels.png"),
    ("03-gameplay", "SNAPPIO_SHOT_GAME", "/tmp/final-game.png"),
    ("04-complete", "SNAPPIO_SHOT_COMPLETE", "/tmp/final-complete.png"),
    ("05-settings", "SNAPPIO_SHOT_SETTINGS", "/tmp/final-settings.png"),
]


def font(size):
    return ImageFont.truetype(FONT_BOLD, size)


def tag_font(size):
    return ImageFont.truetype(FONT_TAG, size)


def gradient(size, start, end):
    w, h = size
    img = Image.new("RGB", size)
    px = img.load()
    for y in range(h):
        for x in range(0, w, 2):
            t = (x / max(1, w - 1) + y / max(1, h - 1)) / 2
            c = tuple(int(start[i] + (end[i] - start[i]) * t) for i in range(3))
            px[x, y] = c
            if x + 1 < w:
                px[x + 1, y] = c
    return img.convert("RGBA")


def blob(layer, cx, cy, r, color, blur):
    ImageDraw.Draw(layer).ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    return layer.filter(ImageFilter.GaussianBlur(blur))


def feature_graphic():
    W, H = 1024, 500
    base = gradient((W, H), (255, 233, 216), (207, 226, 255))
    base = Image.alpha_composite(base, blob(Image.new("RGBA", (W, H), (0, 0, 0, 0)), 180, 90, 200, (255, 255, 255, 120), 80))
    base = Image.alpha_composite(base, blob(Image.new("RGBA", (W, H), (0, 0, 0, 0)), 880, 430, 260, (255, 170, 140, 110), 110))
    d = ImageDraw.Draw(base)
    d.text((62, 84), "SNAPPIO", font=font(92), fill=(232, 93, 66, 255))
    d.text((66, 196), "TIDY UP · SNAP · RELAX", font=tag_font(26), fill=(122, 104, 137, 255))
    d.rounded_rectangle([64, 262, 546, 392], radius=34, fill=(255, 255, 255, 215))
    d.text((94, 288), "30 cozy 3D organizing puzzles", font=font(28), fill=(59, 42, 74, 255))
    d.text((94, 332), "Drag it. Snap it. Relax.", font=font(25), fill=(232, 93, 66, 255))

    icon = Image.open(os.path.join(IMG, "icon.png")).convert("RGBA").resize((300, 300), Image.LANCZOS)
    mask = Image.new("L", (300, 300), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, 299, 299], radius=74, fill=255)
    # soft shadow under the icon tile
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([676, 122, 976, 422], radius=74, fill=(90, 60, 130, 70))
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    base = Image.alpha_composite(base, sh)
    base.paste(icon, (676, 100), mask)
    # sparkle
    sx, sy, sr = 952, 84, 26
    star = []
    for k in range(8):
        ang = math.radians(k * 45 - 90)
        rad = sr if k % 2 == 0 else sr * 0.34
        star.append((sx + rad * math.cos(ang), sy + rad * math.sin(ang)))
    ImageDraw.Draw(base).polygon(star, fill=(255, 255, 255, 240))
    base.convert("RGB").save(os.path.join(OUT, "feature-graphic.png"))


def screenshot(src: str, dst: str):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    # Play's max aspect ratio is 2:1. Keep the whole phone frame and extend the
    # background edges horizontally instead of cropping away HUD content.
    target_w = (h + 1) // 2
    if w < target_w:
        pad_left = (target_w - w) // 2
        pad_right = target_w - w - pad_left
        canvas = Image.new("RGB", (target_w, h))
        if pad_left:
            canvas.paste(im.crop((0, 0, 1, h)).resize((pad_left, h)), (0, 0))
        canvas.paste(im, (pad_left, 0))
        if pad_right:
            canvas.paste(im.crop((w - 1, 0, w, h)).resize((pad_right, h)), (pad_left + w, 0))
        im = canvas
    elif w > target_w:
        left = (w - target_w) // 2
        im = im.crop((left, 0, left + target_w, h))
    im = im.resize((1080, 2160), Image.LANCZOS)
    im.save(dst, optimize=True)


def main():
    os.makedirs(SHOTS, exist_ok=True)
    icon = Image.open(os.path.join(IMG, "icon.png")).convert("RGBA")
    icon.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, "icon-512.png"))
    feature_graphic()
    for name, env, default in SHOT_SOURCES:
        src = os.environ.get(env, default)
        if not os.path.exists(src):
            print("skip (missing)", name, src)
            continue
        screenshot(src, os.path.join(SHOTS, f"{name}.png"))
        print("wrote", os.path.join(SHOTS, f"{name}.png"))
    print("Store assets in", OUT)


if __name__ == "__main__":
    main()
