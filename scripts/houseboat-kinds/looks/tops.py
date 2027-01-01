"""What each houseboat's photo from the water shows: its hull and what stands above its main roof.
Run from the repository root after list.py and plan.py (.cache/houseboat-looks/views.json):
  python3 scripts/houseboat-kinds/looks/tops.py sheets    contact sheets, ten boats each, in .cache/houseboat-looks/tops/
  ... read every sheet by the brief below into .cache/houseboat-looks/tops/*.tsv ...
  python3 scripts/houseboat-kinds/looks/tops.py collect   writes scripts/houseboat-kinds/water-read.json

The brief (2026-12-25, read by Claude Sonnet; against 51 Brouwersgracht boats read apart by Opus, 49 hulls and 50 tops agree):
One line per boat, tab-separated: id, hull, top, pos, clear. The boat is the one across the middle of the photo along the
far bank; wide-angle photos bend straight roofs into an arc, which is no hull and no step.
  hull   ship (steel hull with a rising bow or stern or a curved sheer line) | flat (cabin on a low flat-sided float) | unsure
  top    none (one roof line; also a small step, rooflight, plants, railing, stove pipe) | wheelhouse (short raised steering
         cabin with windows, on a ship) | upper (a second row of FULL-size windows over the first, or a room on the roof
         larger than a wheelhouse; cellar windows at the waterline do not count) | open (ship with a low hold only) | unsure
  pos    where the raised part stands in the photo: left | middle | right | all | -
  clear  yes | no (boat hidden, not there, too dark)"""
import json, os, sys, glob, math, random, urllib.request as u, concurrent.futures as f
V = {o['id']: o for o in json.load(open('.cache/houseboat-looks/views.json')) if o['views']}
OUT = '.cache/houseboat-looks/tops'
os.makedirs(OUT + '/photos', exist_ok=True)

def photo(i):
    p = f'{OUT}/photos/{i}.jpg'; v = V[i]['views'][0]
    if os.path.exists(p): return
    fov = min(100, max(45, math.degrees(2 * math.atan(V[i]['L'] * .75 / v['d']))))
    try: open(p, 'wb').write(u.urlopen(f"https://api.data.amsterdam.nl/panorama/thumbnail/{v['pano']}/?heading={v['heading']:.0f}&width=1000&aspect=1.7&fov={fov:.0f}", timeout=90).read())
    except Exception as e: print(i, e)

def sheets():
    from PIL import Image, ImageDraw, ImageFont
    ids = sorted(V); random.seed(7); random.shuffle(ids)
    with f.ThreadPoolExecutor(12) as ex: list(ex.map(photo, ids))
    font = ImageFont.load_default(20)
    for s in range(0, len(ids), 10):
        sheet = Image.new('RGB', (1616, 5 * 354), 'white'); d = ImageDraw.Draw(sheet)
        for n, i in enumerate(ids[s:s + 10]):
            x, y, p = (n % 2) * 808, (n // 2) * 354, f'{OUT}/photos/{i}.jpg'
            d.text((x + 4, y), i, fill='black', font=font)
            if not os.path.exists(p): continue
            im = Image.open(p).convert('RGB'); w, h = im.size
            sheet.paste(im.crop((0, int(h * .25), w, int(h * .95))).resize((800, int(800 * h * .7 / w))), (x, y + 24))
        sheet.save(f'{OUT}/{s // 10:03d}.jpg', quality=85)

def collect():
    boats = {}
    for p in sorted(glob.glob(OUT + '/*.tsv')):
        for line in open(p):
            t = line.strip('\n').split('\t')
            if len(t) < 5 or t[4].strip() != 'yes' or t[0] not in V: continue
            i, hull, top, pos = t[:4]; row = {}
            if hull != 'unsure': row['hull'] = hull
            if top != 'unsure': row['top'] = top
            # The compass bearing the raised part lies at, seen from the boat's middle; 'middle' for amidships.
            if top in ('wheelhouse', 'upper') and pos in ('left', 'right', 'middle'):
                row['at'] = 'middle' if pos == 'middle' else round(V[i]['views'][0]['heading'] + (90 if pos == 'right' else -90)) % 360
            if row: boats[i] = row
    lines = ',\n'.join(f'{json.dumps(i)}:{json.dumps(boats[i], separators=(",", ":"))}' for i in sorted(boats))
    source = 'City of Amsterdam panoramas taken from the water, 2016-2021 (CC0), read 2026-12-25 by the brief in scripts/houseboat-kinds/looks/tops.py. at: compass bearing of the raised part from the middle of the boat.'
    open('scripts/houseboat-kinds/water-read.json', 'w').write('{"source":' + json.dumps(source) + ',\n"boats":{\n' + lines + '\n}}\n')
    print(len(boats))

{'sheets': sheets, 'collect': collect}[sys.argv[1]]()
