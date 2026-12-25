"""Join the pictured pack fronts into the sheet the game loads: python3 -I scripts/room-kit/pack-art.py <dir with sheet-1..7.jpg or .png>.

Each sheet is 4 x 2 fronts of invented products (Antigravity's image model, 2026-12-25; sheets and prompts in blackmad/map-recall2-screenshots, sources/pack-art).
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
dest = Path(sys.argv[2] if len(sys.argv) > 2 else 'public/canal-drive/room-kit/pack-art.webp')
out.save(dest, quality=82, method=6)
print(dest, dest.stat().st_size // 1024, 'KB')
