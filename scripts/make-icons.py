"""The app icons and the favicon, from the picture of the waving Tolubi.
Run from the repository root:

    python scripts/make-icons.py

Tolubi stands in the middle: the same space above and below, and the face on
the vertical centre line. Centring the whole picture would not do that, because
the raised wing on the left pushes head and body to the right.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).absolute().parents[1]
PUBLIC = ROOT / 'public'
SRC = Image.open(PUBLIC / 'sprites/emoji/custom/lumi-wave.webp').convert('RGBA')
CHICK = SRC.crop(SRC.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox())
TOP, BOTTOM = (120, 200, 255), (190, 234, 255)
FACE = 0.5 + 0.044   # where the beak and the middle of the body are, from the left edge of CHICK


def icon(size, height):
    """size x size pixels, Tolubi `height` (0 to 1) of it tall."""
    n = 1024
    out = Image.new('RGB', (1, n))
    out.putdata([tuple(round(a + (b - a) * y / (n - 1)) for a, b in zip(TOP, BOTTOM)) for y in range(n)])
    out = out.resize((n, n))
    h = round(n * height)
    w = round(CHICK.width * h / CHICK.height)
    chick = CHICK.resize((w, h), Image.LANCZOS)
    out.paste(chick, (round(n / 2 - w * FACE), (n - h) // 2), chick)
    return out.resize((size, size), Image.LANCZOS)


icon(512, 0.80).save(PUBLIC / 'icons/icon-512.png', optimize=True)
icon(192, 0.80).save(PUBLIC / 'icons/icon-192.png', optimize=True)
icon(180, 0.80).save(PUBLIC / 'icons/apple-touch-icon.png', optimize=True)
# Android shows only the middle 72 of its 108 dp, often as a circle: 0.54 keeps the feet in it
icon(512, 0.54).save(PUBLIC / 'icons/icon-maskable-512.png', optimize=True)
icon(64, 0.90).save(PUBLIC / 'favicon.png', optimize=True)
print('icons written')
