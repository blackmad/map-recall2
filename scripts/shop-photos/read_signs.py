"""Shop photo reader, step 2: signs of each building from the text lines read on its cuts (Apple Vision, both the plain and
the brightened cut). A sign counts only when two photos taken from different spots read it at the same place on the wall.

  python read_signs.py --work=<dir> --out=<signs.json>

Work dir: index.json + cuts/ (cut.ts), ocr/raw|prep/<cut>.json (macos-vision-ocr). Output per building: every agreed sign
(text, x and height in metres, letter height, letter and board colour family), the main one, and for each name the game
holds whether a photo shows it and where. Anything one photo alone says is listed as `single` and is not an answer.
"""
import argparse, colorsys, difflib, json, os, re, unicodedata
import numpy as np
from PIL import Image

MIN_VIEWS, SAME_X, SAME_Z = 2, 1.1, 0.4
NOT_A_SIGN = re.compile(r'^(kinkerstr\w*|de ?clerc\w*|kalverstr\w*|oud-?west|zone|ingang|open|sale|actie\W*\d?|scan ?me|we ?pack\W*|tot|welkom|\W*\d[\d\W]*\w?|\d+-\d+ ?h|vergunning\w*|heineken|the balorama|wassen .*|zondags.*|.*(uitverkoo|opheffing|te huur|te koop).*|come in|to get a free|eye test)$', re.I)

def fold(t):
    t = unicodedata.normalize('NFKD', t).replace('ı', 'i')
    return re.sub(r'[^A-Z0-9&]', '', ''.join(c for c in t if not unicodedata.combining(c)).upper())
def like(a, b):
    a, b = fold(a), fold(b)
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() if a and b else 0.0
def contains(name, text):
    """How well `name` is found inside `text` (a sign says more than the name: STERK in 'fresh corner STERK delicatessen')."""
    a, b = fold(name), fold(text)
    if len(a) < 3 or not b: return 0.0
    if len(b) <= len(a): return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
    return max(difflib.SequenceMatcher(None, a, b[i:i + len(a)], autojunk=False).ratio() for i in range(len(b) - len(a) + 1))

def lines_of(work, cut, wall, margin, top):
    out = []
    w = (wall['s1'] - wall['s0'] + 2 * margin); h = top
    for kind in ('raw', 'prep'):
        p = f"{work}/ocr/{kind}/{cut['file']}.json"
        if not os.path.exists(p): continue
        txt = open(p).read()
        for o in (json.loads(txt)['observations'] if txt.strip() else []):
            q = o['quad']; xs = [q[k]['x'] for k in q]; ys = [q[k]['y'] for k in q]
            x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
            out.append(dict(text=o['text'].strip(), conf=o['confidence'], kind=kind, x0=x0 * w - margin, x1=x1 * w - margin, z0=h - y1 * h, z1=h - y0 * h, px=(x0, y0, x1, y1), cut=cut))
    # The same line read on the plain and the brightened cut is one reading: keep the surer, then the longer.
    out.sort(key=lambda l: (-l['conf'], -len(l['text']))); keep = []
    for l in out:
        cx, cz = (l['x0'] + l['x1']) / 2, (l['z0'] + l['z1']) / 2
        dup = next((k for k in keep if k['x0'] - .1 < cx < k['x1'] + .1 and k['z0'] < cz < k['z1']), None)
        if dup: dup['alt'].append(l['text'])
        else: keep.append({**l, 'alt': [l['text']]})
    return keep

def merge_rows(ls):
    """Words side by side in letters of one size are one line: 'Holland' '&' 'Barrett', 'HOTEL' 'LARENDE' only when close."""
    ls = sorted(ls, key=lambda l: l['x0']); out = []
    for l in ls:
        h = l['z1'] - l['z0']
        p = next((p for p in out if abs((p['z0'] + p['z1']) / 2 - (l['z0'] + l['z1']) / 2) < 0.35 * h and 0.6 < h / max(.01, p['z1'] - p['z0']) < 1.7 and -0.1 < l['x0'] - p['x1'] < 0.8 * h), None)
        if p: p.update(text=p['text'] + ' ' + l['text'], x1=max(p['x1'], l['x1']), z0=min(p['z0'], l['z0']), z1=max(p['z1'], l['z1']), conf=min(p['conf'], l['conf']), px=(min(p['px'][0], l['px'][0]), min(p['px'][1], l['px'][1]), max(p['px'][2], l['px'][2]), max(p['px'][3], l['px'][3])), alt=p['alt'] + l['alt'] + [p['text'] + ' ' + l['text']])
        else: out.append(dict(l))
    return out

# ---- colour ---------------------------------------------------------------------
def white_point(im):
    """The picture's own white: its brightest nearly neutral pixels (painted woodwork), so shade does not tint a sign."""
    a = np.asarray(im.resize((max(1, im.width // 6), max(1, im.height // 6)))).reshape(-1, 3).astype(float)
    mx, mn = a.max(1), a.min(1); ok = a[(mx < 250) & (mn / np.maximum(mx, 1) > 0.6)]
    if len(ok) < 50: return np.array([255., 255., 255.])
    lum = ok.mean(1); return np.maximum(np.median(ok[lum >= np.percentile(lum, 97)], 0), 60)
def family(c):
    r, g, b = [min(1, max(0, v / 255)) for v in c]; h, s, v = colorsys.rgb_to_hsv(r, g, b); h *= 360; chroma = v * s
    if chroma < .13 or (v < .22 and chroma < .1): return 'black' if v < .38 else 'grey' if v < .66 else 'white'
    if h < 14 or h >= 335: return 'red'
    if h < 40: return 'brown' if v < .55 else 'orange'
    if h < 70: return 'yellow'
    if h < 170: return 'green'
    if h < 262: return 'blue'
    return 'purple'
def kmeans(px, k=3):
    c = px[np.argsort(px.sum(1))[np.linspace(0, len(px) - 1, k).astype(int)]]
    for _ in range(12):
        d = ((px[:, None] - c[None]) ** 2).sum(2).argmin(1); c = np.array([px[d == i].mean(0) if (d == i).any() else c[i] for i in range(k)])
    return c, np.bincount(d, minlength=k) / len(px)
def colours(work, line, white):
    im = Image.open(f"{work}/cuts/{line['cut']['file']}").convert('RGB'); x0, y0, x1, y1 = line['px']; W, H = im.size
    h = (y1 - y0) * H; box = [x0 * W, y0 * H, x1 * W, y1 * H]
    inn = np.asarray(im.crop([int(v) for v in box])).reshape(-1, 3).astype(float)
    if len(inn) < 60 or h < 7: return None
    ring = [np.asarray(im.crop([int(v) for v in b])).reshape(-1, 3).astype(float) for b in ((box[0], box[1] - .3 * h, box[2], box[1] - .08 * h), (box[0], box[3] + .08 * h, box[2], box[3] + .3 * h))]
    ring = np.concatenate([r for r in ring if len(r)] or [inn]); gain = 235 / white
    # Two colours along the axis that parts them; the one nearer the strip just outside the letters is the board. Thin
    # letters blur into the board, so the letters' colour is that of their pixels furthest from it.
    c, share = kmeans(inn, 2); near = np.median(ring, 0)
    # Lettering rarely fills its box; only when both shares are close does the strip outside decide.
    g = int(share.argmax()) if share.max() > .6 else int(((c - near) ** 2).sum(1).argmin()); axis = c[1 - g] - c[g]; d = np.linalg.norm(axis)
    if d < 28 or share[1 - g] < .06: return None
    t = (inn - c[g]) @ axis / d; ink = np.median(inn[t >= np.percentile(t, 100 - 30 * share[1 - g])], 0); board = np.median(inn[t <= np.percentile(t, 100 * share[g] * .7)], 0)
    return dict(letters=family(ink * gain), board=family(board * gain), ink=[int(v) for v in np.clip(ink * gain, 0, 255)], boardRgb=[int(v) for v in np.clip(board * gain, 0, 255)])

def agree(vals):
    vals = [v for v in vals if v]
    if len(vals) < MIN_VIEWS: return None
    top = max(set(vals), key=vals.count)
    return top if vals.count(top) >= MIN_VIEWS and vals.count(top) / len(vals) > .5 else None

def read(work, s):
    wall, L = s['wall'], s['wall']['s1'] - s['wall']['s0']
    per = [merge_rows(lines_of(work, c, wall, s['marginM'], s['topM'])) for c in s['cuts']]
    whites = {c['file']: white_point(Image.open(f"{work}/cuts/{c['file']}").convert('RGB')) for c in s['cuts']}
    groups = []
    for v, ls in enumerate(per):
        for l in ls:
            cx, cz = (l['x0'] + l['x1']) / 2, (l['z0'] + l['z1']) / 2
            if len(fold(l['text'])) < 3: continue
            g = next((g for g in groups if v not in g['views'] and abs(g['x'] - cx) < SAME_X + .03 * abs(s['cuts'][v]['obliquityDeg'] - s['cuts'][g['first']]['obliquityDeg']) and abs(g['z'] - cz) < SAME_Z and max(like(l['text'], m['text']) for m in g['m']) >= .6), None)
            if g: g['m'].append(l); g['views'].add(v)
            else: groups.append(dict(m=[l], views={v}, first=v, x=cx, z=cz))
    signs, single = [], []
    for g in groups:
        # x and height from the squarest view: a sign that stands out from the wall slides sideways in a slant view.
        b = min(g['m'], key=lambda l: l['cut']['obliquityDeg']); cx, cz = (b['x0'] + b['x1']) / 2, (b['z0'] + b['z1']) / 2
        if not -.15 < cx < L + .15: continue
        texts = [m['text'] for m in g['m']]; best = max(texts, key=lambda t: (sum(like(t, u) for u in texts), len(t)))
        r = dict(text=best, x=round(cx, 2), z=round(cz, 2), widthM=round(b['x1'] - b['x0'], 2), letterM=round(b['z1'] - b['z0'], 2), views=len(g['views']), agreement=round(sum(like(best, u) for u in texts) / len(texts), 2))
        if len(g['views']) < MIN_VIEWS: single.append(r); continue
        cs = [c for c in (colours(work, m, whites[m['cut']['file']]) for m in g['m']) if c]
        r.update(letters=agree([c['letters'] for c in cs]), board=agree([c['board'] for c in cs]), sign=not NOT_A_SIGN.match(best.strip()) and cz > 1.2 and b['x0'] > -.35 and b['x1'] < L + .35, file=b['cut']['file'], px=b['px'])
        signs.append(r)
    known = lambda r: any(contains(n.lstrip('@').replace('-', ' '), r['text']) >= .8 for n in s['names'])
    # A main sign is large lettering over the shop window, or lower down (on the glass) only when it is a name we know.
    cand = [r for r in signs if r['sign'] and r['agreement'] >= .8 and (known(r) or (r['z'] > 2.4 and r['letterM'] * r['widthM'] > .12))]
    main = max(cand, key=lambda r: r['letterM'] * r['widthM'] * (1.5 if r['z'] > 2.5 else 1), default=None)
    names = {}
    for n in s['names']:
        n2 = n.lstrip('@').replace('-', ' ')
        hits = [(contains(n2, max(m['alt'] + [m['text']], key=lambda t: contains(n2, t))), v, m) for v, ls in enumerate(per) for m in ls]
        hits = [h for h in hits if h[0] >= .8 and -.3 < (h[2]['x0'] + h[2]['x1']) / 2 < L + .3]
        views = {h[1] for h in hits}
        if len(views) >= MIN_VIEWS:
            v0 = min(views, key=lambda v: s['cuts'][v]['obliquityDeg']); b = max((h[2] for h in hits if h[1] == v0), key=lambda m: (m['z1'] - m['z0']) * (m['x1'] - m['x0']))
            names[n] = dict(seen=True, x=round((b['x0'] + b['x1']) / 2, 2), z=round((b['z0'] + b['z1']) / 2, 2), views=len(views))
        else: names[n] = dict(seen=None, views=len(views))
    return dict(pand=s['pand'], address=s['address'], photos=len(s['cuts']), names=names, main=main, signs=signs, single=single)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--work', required=True); ap.add_argument('--out', required=True); a = ap.parse_args()
    from concurrent.futures import ProcessPoolExecutor
    idx = [s for s in json.load(open(a.work + '/index.json')) if s.get('cuts')]
    with ProcessPoolExecutor(3) as e: out = list(e.map(read, [a.work] * len(idx), idx))
    json.dump(out, open(a.out, 'w'), indent=1, ensure_ascii=False); print(len(out), 'buildings,', sum(bool(o['main']) for o in out), 'with an agreed main sign')
