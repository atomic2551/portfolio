"""Adds a picture to the site: python tools/img.py <file> <name> [widths, default 640,1400]
Writes assets/img/<name>-<width>.webp and records the size in src/sizes.json. Needs Pillow."""
import json, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SIZES = os.path.join(ROOT, "src", "sizes.json")


def add(im, name, widths=(640, 1400), quality=79):
    keep = im.mode in ("RGBA", "LA", "P")
    im = im.convert("RGBA" if keep else "RGB")
    widths = sorted({min(w, im.width) for w in widths})
    for w in widths:
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(os.path.join(ROOT, "assets", "img", f"{name}-{w}.webp"), quality=quality, method=6)
    sizes = json.load(open(SIZES, encoding="utf8")) if os.path.exists(SIZES) else {}
    sizes[name] = {"size": [widths[-1], round(im.height * widths[-1] / im.width)], "widths": widths}
    json.dump(dict(sorted(sizes.items())), open(SIZES, "w", encoding="utf8"), indent=0)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    add(Image.open(sys.argv[1]), sys.argv[2], tuple(int(w) for w in sys.argv[3].split(",")) if len(sys.argv) > 3 else (640, 1400))
