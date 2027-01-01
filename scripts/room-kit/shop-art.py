"""Join the pictured book covers and posters into the sheet the shop rooms load: python3 -I scripts/room-kit/shop-art.py <folder> [--sheet out.png]

<folder> holds covers-1..4 and posters-1..2 (.png or .jpg), each 4 x 2 pictures of 2:3 parted by white gaps (Antigravity's image
model, 2026-12-25; sheets and prompts in blackmad/map-recall2-screenshots, sources/shop-art). The gaps are found, not assumed: the
model's grids are a few pixels off. The order here is the order of cells in src/canalRecall/roomKit/shopArt.ts. Also writes each
picture's average colour, which stands for it down the street; rebake the packs after (scripts/room-kit/build.ts --only gifts,
then cafe, bar, restaurant and posters).
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

W, COLS = 128, 8
folder = Path(sys.argv[1])
OUT, TONES = Path('public/canal-drive/room-kit/shop-art.webp'), Path('src/canalRecall/roomKit/shopArtTones.json')


def spans(white, n, what):
    """The n runs that are not gap along one axis, given for each line how much of it is white."""
    ink = np.concatenate([[False], white < 0.93, [False]])
    runs = [r for r in np.flatnonzero(ink[1:] != ink[:-1]).reshape(-1, 2) if r[1] - r[0] > len(white) / n * 0.5]
    if len(runs) != n:
        raise SystemExit(f'{what}: {len(runs)} pictures where {n} were asked for')
    return runs


def pictures(name):
    im = Image.open(next(folder.glob(f'{name}.*'))).convert('RGB')
    white = (np.asarray(im) > 238).all(axis=2)
    for y0, y1 in spans(white.mean(axis=1), 2, f'{name} rows'):
        for x0, x1 in spans(white[y0:y1].mean(axis=0), 4, f'{name} columns'):
            inset = max(2, round((x1 - x0) * 0.012))
            yield im.crop((x0 + inset, y0 + inset, x1 - inset, y1 - inset))


covers = [p for n in range(1, 5) for p in pictures(f'covers-{n}')]
posters = [p for n in (1, 2) for p in pictures(f'posters-{n}')]
sheet, tones = Image.new('RGB', (W * COLS, 1024)), []
for k, im in enumerate(covers + posters):
    cover = k < len(covers); h = 128 if cover else 256; row = k // COLS
    sheet.paste(im.resize((W, h), Image.LANCZOS), (k % COLS * W, row * 128 if cover else 512 + (row - 4) * 256))
    linear = (np.asarray(im.resize((32, 48), Image.BOX), dtype=float) / 255) ** 2.2
    tones.append('#%02x%02x%02x' % tuple(round(255 * v ** (1 / 2.2)) for v in linear.mean(axis=(0, 1))))
sheet.save(OUT, quality=84, method=6)
TONES.write_text(json.dumps(tones) + '\n')
if '--sheet' in sys.argv:
    sheet.save(sys.argv[sys.argv.index('--sheet') + 1])
print(OUT, sheet.size, OUT.stat().st_size, 'bytes;', len(covers), 'covers,', len(posters), 'posters')
