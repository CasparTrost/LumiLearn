"""Tolubi's Android launcher icons and splash pictures, from the app's own
icons (public/icons: the chick). Run from the repository root:

    python scripts/android/make-icons.py

Writes into android/app/src/main/res (mipmap-*, drawable*/splash.png) and
store/play-icon-512.png. public/icons come from scripts/make-icons.py: run that first.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).absolute().parents[2]   # not resolve(): keeps a short (subst) drive short
RES = ROOT / 'android/app/src/main/res'
ICON = Image.open(ROOT / 'public/icons/icon-512.png').convert('RGBA')
MASKABLE = Image.open(ROOT / 'public/icons/icon-maskable-512.png').convert('RGBA')
CHICK = Image.open(ROOT / 'public/sprites/emoji/custom/lumi-wave.webp').convert('RGBA')   # no background
CREAM = (255, 245, 223, 255)   # manifest.webmanifest background_color #FFF5DF

def scaled(img, size):
    return img.resize((size, size), Image.LANCZOS)

# legacy launcher icon (48dp) and adaptive foreground (108dp), per density
DENSITIES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for name, f in DENSITIES.items():
    d = RES / f'mipmap-{name}'
    d.mkdir(parents=True, exist_ok=True)
    s = round(48 * f)
    scaled(ICON, s).save(d / 'ic_launcher.png')
    mask = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, s * 4 - 1, s * 4 - 1), fill=255)
    rnd = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    rnd.paste(scaled(ICON, s), (0, 0), mask.resize((s, s), Image.LANCZOS))
    rnd.save(d / 'ic_launcher_round.png')
    # the maskable icon keeps the chick inside its safe zone: filling the
    # 108dp foreground with it leaves the chick within the 72dp the launcher shows
    scaled(MASKABLE, round(108 * f)).save(d / 'ic_launcher_foreground.png')

# splash pictures (the pre-Android-12 launch background): the chick on cream,
# at the sizes the Capacitor template ships
for png in RES.glob('drawable*/splash.png'):
    w, h = Image.open(png).size
    canvas = Image.new('RGBA', (w, h), CREAM)
    side = int(min(w, h) * 0.42)
    chick = scaled(CHICK, side)
    canvas.paste(chick, ((w - side) // 2, (h - side) // 2), chick)
    canvas.convert('RGB').save(png)

store = ROOT / 'store'
store.mkdir(exist_ok=True)
ICON.convert('RGB').save(store / 'play-icon-512.png')
print('icons written')
