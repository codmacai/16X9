"""Colour versions of the client logos on About, for where the light falls on them.

The logos in public/about/clients are white silhouettes (their shading held in transparency). This
writes each one, in its brand's colour, to public/about/clients/colour/<name>.webp, exactly over its
silhouette. Correct a colour below and run it again (python3 scripts/colour-logos.py), or drop in the
brand's own colour logo under the same name and size instead.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/about/clients"
OUT = SRC / "colour"

# one colour for the whole logo; a list colours it letter by letter, left to right
COLOURS = {
    "24print": "#1a1a1a",
    "ajax": "#111111",
    "avon": "#111111",
    "coca-cola": "#e41e2b",
    "colgate": "#e2231a",
    "dm": "#1a1a1a",
    "fedoriv": "#111111",
    "gms": "#1a1a1a",
    "google": ["#4285f4", "#ea4335", "#fbbc05", "#4285f4", "#34a853", "#ea4335"],
    "gsk": "#f36633",
    "macpaw": "#111111",
    "nova-poshta": "#da291c",
    "olx": "#002f34",
    "oschadbank": "#0e9f4f",
    "pg": "#003da5",
    "readdle": "#111111",
    "softserve": "#111111",
    "watsons": "#00a0af",
    "yodezeen": "#111111",
    "zarina": "#111111",
}


def rgb(hex_):
    return tuple(int(hex_[i : i + 2], 16) for i in (1, 3, 5))


def letters(alpha, w, h):
    """the logo's letters, as runs of columns with ink in them"""
    a = alpha.load()
    runs, start = [], None
    for x in range(w + 1):
        ink = x < w and any(a[x, y] > 60 for y in range(h))
        if ink and start is None:
            start = x
        if not ink and start is not None:
            runs.append((start, x - 1))
            start = None
    return runs


def main():
    OUT.mkdir(exist_ok=True)
    for name, colour in COLOURS.items():
        im = Image.open(SRC / f"{name}.webp").convert("RGBA")
        w, h = im.size
        alpha = im.getchannel("A")
        out = Image.new("RGBA", (w, h))
        if isinstance(colour, list):
            runs = letters(alpha, w, h)
            assert len(runs) == len(colour), f"{name}: {len(runs)} letters, {len(colour)} colours"
            a = alpha.load()
            for (x0, x1), c in zip(runs, colour):
                top = max(a[x, y] for x in range(x0, x1 + 1) for y in range(h)) or 255
                for x in range(x0, x1 + 1):
                    for y in range(h):
                        # each letter at full strength (the silhouette held them as greys)
                        out.putpixel((x, y), (*rgb(c), min(255, round(a[x, y] * 255 / top))))
        else:
            out = Image.new("RGBA", (w, h), (*rgb(colour), 0))
            out.putalpha(alpha)
        out.save(OUT / f"{name}.webp", "WEBP", lossless=True)
        print(name, colour)


if __name__ == "__main__":
    main()
