"""Join the pictured pack fronts into the sheet the game loads: python3 -I scripts/room-kit/pack-art.py <dir with sheet-1..10.jpg or .png>.

Each sheet is 4 x 2 invented fronts, 8 to 10 with a Dutch brand's name in plain letters and no logo (Antigravity's image model, 2026-12-25; sheets and prompts in blackmad/map-recall2-screenshots, sources/pack-art).
Order here is the order of LABEL in src/canalRecall/roomKit/labels.ts.
"""
import sys
from pathlib import Path
from PIL import Image

W, H, COLS = 128, 256, 8
src = Path(sys.argv[1])
out = Image.new('RGB', (W * COLS, H * 7))
for row, sheet in enumerate([4, 5, 6, 7, 1, 2, 3]):
    # Sheet 5 has a strip of another shade along the top of every pack.
    top = 0.03 if sheet == 5 else 0.008
    im = Image.open(next(src.glob(f'sheet-{sheet}.*'))).convert('RGB')
    cw, ch = im.width / 4, im.height / 2
    for i in range(8):
        x, y = (i % 4) * cw, (i // 4) * ch
        # A hair off each edge, where a neighbour can bleed in.
        cell = im.crop((round(x + cw * 0.012), round(y + ch * top), round(x + cw * 0.988), round(y + ch * 0.992)))
        out.paste(cell.resize((W, H), Image.LANCZOS), (i * W, row * H))
# Dutch household names (David 2026-12-25: "could use these"), the word in plain letters and no logo, in place of the
# generic pack of their kind: cell of LABEL -> (sheet, place on it).
BRANDS = {
    47: (8, 0), 52: (8, 1), 54: (8, 2), 46: (8, 3), 45: (8, 4), 8: (8, 5), 10: (8, 6), 44: (8, 7),  # hagelslag, beschuit, ontbijtkoek, jam, vla, melk, drinkyoghurt, Fristi
    2: (9, 0), 3: (9, 1), 14: (9, 2), 16: (9, 3), 0: (9, 4), 1: (9, 5), 12: (9, 6), 19: (9, 7),  # koffie, thee, siroop, erwtensoep, pannenkoeken, macaroni, ketjap, appelmoes
    13: (10, 1), 50: (10, 2), 51: (10, 3), 5: (10, 4), 53: (10, 5), 15: (10, 7),  # fritessaus, wasmiddel, wc-papier, fruitbiscuit, the other hagelslag, cassis
}
for cell, (sheet, i) in BRANDS.items():
    im = Image.open(next(src.glob(f'sheet-{sheet}.*'))).convert('RGB')
    cw, ch = im.width / 4, im.height / 2
    x, y = (i % 4) * cw, (i // 4) * ch
    pack = im.crop((round(x + cw * 0.012), round(y + ch * 0.008), round(x + cw * 0.988), round(y + ch * 0.992)))
    out.paste(pack.resize((W, H), Image.LANCZOS), (cell % COLS * W, cell // COLS * H))
dest = Path(sys.argv[2] if len(sys.argv) > 2 else 'public/canal-drive/room-kit/pack-art.webp')
out.save(dest, quality=82, method=6)
print(dest, dest.stat().st_size // 1024, 'KB')
