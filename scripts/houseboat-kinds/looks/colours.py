"""What colour each houseboat's photo from the water shows, to catch the pixel readings of read.py that are plainly wrong.
Run from the repository root after plan.py (views.json) and tops.py sheets (the photos):
  python3 scripts/houseboat-kinds/looks/colours.py sheets   contact sheets of 24 boats in .cache/houseboat-looks/colours/
  ... read every sheet by the brief below into .cache/houseboat-looks/colours/*.tsv ...
  npx tsx scripts/houseboat-kinds/looks/drawn.ts            the colours the game has now
  python3 scripts/houseboat-kinds/looks/colours.py apply    corrects houseboat-looks.json where the photo clearly differs

The brief (2026-12-25, read by Claude Sonnet, who did not see the colours drawn in the game):
One line per boat, tab-separated: id, wall, hull, sure. The boat is the one across the middle of the photo.
  wall  the main colour of the cabin's side walls, not the roof edge, window frames, doors or reflections. Judge the paint
        or wood itself, not the light: a white wall in shadow is white, a black one in the sun is black. One of
        white cream lightgrey grey darkgrey black brown lightwood red green blue yellow orange pink purple none
        (brown: stained or weathered wood; lightwood: fresh yellow or orange wood; none: no cabin or not visible)
  hull  the main colour of a ship's steel side, same words; - for a flat float
  sure  yes | no (dark, hidden, far away, or two colours share the wall evenly)"""
import json, os, sys, glob, math, random
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from read import lab, lin, srgb, hexof
V = {o['id']: o for o in json.load(open('.cache/houseboat-looks/views.json')) if o['views']}
OUT, PHOTOS = '.cache/houseboat-looks/colours', '.cache/houseboat-looks/tops/photos'
LOOKS = 'public/data/extracts/amsterdam/houseboat-looks.json'
PARTS = ('looks', 'shapes', 'forms', 'windows')
os.makedirs(OUT, exist_ok=True)

def cropped(i):
    from PIL import Image
    im = Image.open(f'{PHOTOS}/{i}.jpg').convert('RGB'); w, h = im.size; c = int(w * .47); y = max(0, int(h * .56 - c / 2))
    return im.crop((0, y, w, y + c))

def sheets():
    from PIL import Image, ImageDraw, ImageFont
    ids = [i for i in sorted(V) if os.path.exists(f'{PHOTOS}/{i}.jpg')]; random.seed(11); random.shuffle(ids); font = ImageFont.load_default(15)
    for s in range(0, len(ids), 24):
        sheet = Image.new('RGB', (1560, 8 * 194), 'white'); d = ImageDraw.Draw(sheet)
        for n, i in enumerate(ids[s:s + 24]):
            x, y = (n % 3) * 520, (n // 3) * 194
            d.text((x + 4, y), i, fill='black', font=font); im = cropped(i).resize((516, 242)); sheet.paste(im.crop((0, 40, 516, 214)), (x, y + 18))
        sheet.save(f'{OUT}/{s // 24:03d}.jpg', quality=88)
    print(len(ids), 'boats')

# Light hulls looked at again one by one (Opus, 2026-12-25): here the white is the cabin or a band over a dark hull.
NOT_THE_HULL = {'w268998709', 'w630858030', 'w266604419', 'w268459051', 'w266625855', 'w267107834', 'w266620715'}

def lab_of(h): return lab(np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)]]))[0]

def fits(word, L, a, b):
    """Could this colour go by that word? Wide on purpose (5th to 95th percentile of the boats where both readings agree):
    only a colour outside it is plainly another one. Works on numbers and on arrays."""
    c = np.hypot(a, b)
    return {'white': (L > 62) & (c < 16), 'cream': (L > 58) & (b > -4) & (c < 32), 'lightgrey': (L > 48) & (c < 18), 'grey': (L > 28) & (L < 85) & (c < 18),
            'darkgrey': (L < 62) & (c < 16), 'black': (L < 50) & (c < 16), 'brown': (L < 74) & (b > -5) & (a > -3), 'lightwood': (L > 40) & (b > 14) & (a > 0),
            'red': (a > 6) & (b > -8) & (L < 58), 'green': (a < -3) & (b > -8), 'blue': (b < -4) & (a < 8), 'yellow': (b > 18) & (a < 14), 'orange': (b > 18) & (a > 8),
            'pink': (a > 6) & (L > 55), 'purple': (a > 4) & (b < -2)}[word]

def from_photo(i, part, word):
    """The colour of that name in the part's place on the thumbnails, brought to white as read.py does; None when it shows on under a tenth."""
    from PIL import Image
    best = None
    for k, v in enumerate(V[i]['views'][:2]):
        read = next((e for e in READ.get(i, []) if e['v'] == k), None); p = f'.cache/houseboat-looks/th/{i}_{k}.jpg'
        if not read or not os.path.exists(p): continue
        im = np.asarray(Image.open(p).convert('RGB')); d = v['d']; Y = lambda z: int(282 + 519.6 * (1.6 - z) / d)
        hw = min(3.2, V[i]['L'] * min(v['f'], 1 - v['f']) * .9) * v['cs'] * 519.6 / d; z1, z0 = (2.15, .95) if part == 'wall' else (1.1, .2)
        px = im[max(0, Y(z1)):min(400, Y(z0)), max(0, int(300 - hw)):min(600, int(300 + hw))].reshape(-1, 3)
        if len(px) < 80: continue
        c = np.clip(srgb(np.clip(lin(px / 255.) / read['ref'] * .82, 0, 1)) * 255, 0, 255); X = lab(c); m = fits(word, X[:, 0], X[:, 1], X[:, 2])
        # A white or cream keeps no tint of the sky or the water.
        if word == 'white': m &= np.hypot(X[:, 1], X[:, 2]) < 9
        if word == 'cream': m &= (X[:, 1] > -5) & (X[:, 2] > 2)
        if best is None or m.mean() > best[0]: best = (m.mean(), hexof(np.median(c[m], 0)) if m.any() else None)
    return best[1] if best and best[0] >= .1 and fits(word, *lab_of(best[1])) else None

def apply():
    """drawn.json, from drawn.ts: the colour each boat has now, read or taken from the shares ({id: {kind, wall, hull}})."""
    global READ
    READ = json.load(open('.cache/houseboat-looks/read.json')); drawn = json.load(open(OUT + '/drawn.json')); data = json.load(open(LOOKS)); looks = data['looks']
    rows = [t for p in sorted(glob.glob(OUT + '/r*.tsv')) for t in (l.strip().split('\t') for l in open(p)) if len(t) == 4 and t[3] == 'yes' and t[0] in drawn]
    changed, usual = [], {}
    for part, col in (('wall', 1), ('hull', 2)):
        right = {}
        for t in rows:
            hexes = (looks.get(t[0]) or {}).get(part)
            if t[col] not in ('none', '-') and hexes and fits(t[col], *lab_of(hexes)): right.setdefault(t[col], []).append(lab_of(hexes).tolist() + [hexes])
        for w, l in right.items(): m = np.median([x[:3] for x in l], 0); usual[part, w] = min(l, key=lambda x: np.linalg.norm(np.array(x[:3]) - m))[3]
        for t in rows:
            i, w = t[0], t[col]
            if w in ('none', '-') or (part == 'hull' and (drawn[i]['kind'] == 'ark' or i in NOT_THE_HULL)) or fits(w, *lab_of(drawn[i][part])): continue
            new = from_photo(i, part, w); hexes = new or usual.get((part, w)) or usual.get(('wall', w))
            # Near enough stays: a clear difference only, so the look David liked is not repainted.
            if hexes and np.linalg.norm(lab_of(hexes) - lab_of(drawn[i][part])) >= (10 if w in ('red', 'green', 'blue') else 14): changed.append((i, part, w, drawn[i][part], hexes, bool(new), part in (looks.get(i) or {})))
    for i, part, w, old, new, *_ in changed: looks.setdefault(i, {})[part] = new
    row = lambda d: '{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(v, separators=(',', ':')) for k, v in sorted(d.items())) + '\n}'
    head = {k: v for k, v in data.items() if k not in PARTS}
    open(LOOKS, 'w').write(json.dumps(head, separators=(',', ':'))[:-1] + ''.join(f',\n"{k}":' + row(data[k]) for k in PARTS if k in data) + '}\n')
    json.dump(changed, open(OUT + '/changed.json', 'w'))
    from collections import Counter
    print(len(rows), 'sure readings;', len({c[0] for c in changed}), 'boats changed;', Counter((c[1], c[2]) for c in changed), 'from the photo', sum(c[5] for c in changed), 'had a reading', sum(c[6] for c in changed))

if __name__ == '__main__':
    {'sheets': sheets, 'apply': apply}[sys.argv[1]]()
