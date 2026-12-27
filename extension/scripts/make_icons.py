"""Draws the Sopankan icon: a speech bubble with a big S and the red squiggle.

Usage: python extension/scripts/make_icons.py   (needs Pillow)
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

EXT = Path(__file__).resolve().parent.parent
ROOT = EXT.parent
OUT = EXT / "icons"

RED = (201, 50, 58, 255)
PAPER = (255, 250, 240, 255)
INK = (18, 16, 26, 255)
SIZE = 1024


def draw_icon():
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # rounded red tile
    m, r = 36, 224
    d.rounded_rectangle((m, m, SIZE - m, SIZE - m), radius=r, fill=RED)

    # speech bubble + tail
    d.polygon([(268, 640), (430, 640), (292, 812)], fill=PAPER)
    bx0, by0, bx1, by1, br = 176, 196, 848, 664, 150
    d.rounded_rectangle((bx0, by0, bx1, by1), radius=br, fill=PAPER)

    # big S, centred in the bubble
    font = ImageFont.truetype(str(ROOT / "source/inter-regular.ttf"), 360)
    sw = 22  # fake bold with a stroke
    l, t, rr, b = d.textbbox((0, 0), "S", font=font, stroke_width=sw)
    cx, cy = 512, 372
    d.text((cx - (l + rr) / 2, cy - (t + b) / 2), "S", font=font, fill=INK, stroke_width=sw, stroke_fill=INK)

    # red squiggle under the S
    x0, x1, y, amp, waves, width = 366, 658, 586, 15, 3, 24
    pts = []
    steps = 120
    for i in range(steps + 1):
        u = i / steps
        x = x0 + (x1 - x0) * u
        pts.append((x, y + amp * math.sin(u * waves * 2 * math.pi)))
    d.line(pts, fill=RED, width=width, joint="curve")
    for p in (pts[0], pts[-1]):
        d.ellipse((p[0] - width / 2, p[1] - width / 2, p[0] + width / 2, p[1] + width / 2), fill=RED)

    return img


def main():
    OUT.mkdir(exist_ok=True)
    base = draw_icon()
    for size in (128, 48, 32, 16):
        icon = base.resize((size, size), Image.LANCZOS)
        icon.save(OUT / f"icon{size}.png")
        print(f"wrote icons/icon{size}.png")
    if "--preview" in sys.argv:
        base.resize((256, 256), Image.LANCZOS).save(OUT / "preview.png")
        print("wrote icons/preview.png")


if __name__ == "__main__":
    main()
