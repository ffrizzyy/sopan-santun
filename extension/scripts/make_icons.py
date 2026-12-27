"""Builds the toolbar icons from the Sopan Sans logo pack.

Usage: python extension/scripts/make_icons.py   (needs Pillow)

icons/source/logo-small.png   (#! mark)  -> icon16.png, icon32.png
icons/source/logo-primary.png (bubble)  -> icon48.png, icon128.png
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "icons"
SRC = OUT / "source"


def main():
    art = {
        "small": Image.open(SRC / "logo-small.png").convert("RGBA"),
        "primary": Image.open(SRC / "logo-primary.png").convert("RGBA"),
    }
    for key, sizes in (("small", (16, 32)), ("primary", (48, 128))):
        for size in sizes:
            art[key].resize((size, size), Image.LANCZOS).save(OUT / f"icon{size}.png")
            print(f"wrote icons/icon{size}.png")


if __name__ == "__main__":
    main()
