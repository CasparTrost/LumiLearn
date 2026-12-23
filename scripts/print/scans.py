"""Helper of scripts/print/pdf.mjs.

    scans.py out.pdf a.png b.png …      sheets as one-bit pictures in one PDF, 300 dpi
    scans.py --picture out.webp a.png   the small picture of a sheet for a page
    scans.py --jpeg out.jpg a.webp      a picture of the app on white, for a sheet
"""
import sys
from PIL import Image

args = sys.argv[1:]
if args[0] == '--picture':
    im = Image.open(args[2]).convert('RGB')
    im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS)
    im.save(args[1], quality=82, method=6)
elif args[0] == '--jpeg':
    im = Image.open(args[2]).convert('RGBA')
    im.thumbnail((520, 520), Image.LANCZOS)
    white = Image.new('RGB', im.size, 'white')
    white.paste(im, mask=im.getchannel('A'))
    white.save(args[1], quality=88, optimize=True)
else:
    pages = [Image.open(f).convert('L').point(lambda v: 255 if v > 150 else 0).convert('1') for f in args[1:]]
    pages[0].save(args[0], save_all=True, append_images=pages[1:], resolution=300, title='Tolubi', author='tolubi.com')
