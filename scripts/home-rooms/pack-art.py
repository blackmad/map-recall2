"""Cuts the generated picture sheets into the one the living rooms use (look/homeArt.ts).

    python3 scripts/home-rooms/pack-art.py <folder> [--check sheet.jpg]

<folder> holds the sheets and picks.json: {"landscape": [["landscape-1.png", 3, 3, 0], ...], "portrait": [...]}, a picture as
[file, columns, rows, index in reading order], eight of each. A sheet is a grid of pictures parted by white gaps; the gaps are
found, not assumed, because the image model's grids are a few pixels off.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

CELL, COLS, OUT = 256, 4, Path('public/canal-drive/materials/home-art/pictures.webp')


def spans(white, n, what):
    """The n runs that are not gap along one axis, given for each line how much of it is white."""
    ink = np.concatenate([[False], white < 0.93, [False]])
    edges = np.flatnonzero(ink[1:] != ink[:-1]).reshape(-1, 2)
    runs = [r for r in edges if r[1] - r[0] > len(white) / n * 0.5]
    if len(runs) != n:
        raise SystemExit(f'{what}: {len(runs)} pictures across where {n} were asked for')
    return runs


def cut(path, cols, rows, index):
    im = Image.open(path).convert('RGB')
    white = (np.asarray(im) > 238).all(axis=2)
    x0, x1 = spans(white.mean(axis=0), cols, f'{path} columns')[index % cols]
    y0, y1 = spans(white.mean(axis=1), rows, f'{path} rows')[index // cols]
    inset = max(2, round((x1 - x0) * 0.012))
    return im.crop((x0 + inset, y0 + inset, x1 - inset, y1 - inset))


def fit(im, aspect):
    """The middle of a picture at the shape its frame has, squeezed to the cell."""
    w, h = im.size
    if w / h > aspect:
        d = (w - h * aspect) / 2; im = im.crop((round(d), 0, round(w - d), h))
    else:
        d = (h - w / aspect) / 2; im = im.crop((0, round(d), w, round(h - d)))
    return im.resize((CELL, CELL), Image.LANCZOS)


folder = Path(sys.argv[1]); picks = json.loads((folder / 'picks.json').read_text())
assert len(picks['landscape']) == len(picks['portrait']) == 8, 'eight landscapes and eight portraits'
cells = [fit(cut(folder / f, c, r, i), 1.04 / 0.76) for f, c, r, i in picks['landscape']] + [fit(cut(folder / f, c, r, i), 0.75) for f, c, r, i in picks['portrait']]
sheet = Image.new('RGB', (CELL * COLS, CELL * (len(cells) // COLS)))
for k, im in enumerate(cells):
    sheet.paste(im, (k % COLS * CELL, k // COLS * CELL))
OUT.parent.mkdir(parents=True, exist_ok=True)
sheet.save(OUT, quality=82, method=6)
if '--check' in sys.argv:
    sheet.save(sys.argv[sys.argv.index('--check') + 1], quality=90)
print(OUT, sheet.size, OUT.stat().st_size, 'bytes')
