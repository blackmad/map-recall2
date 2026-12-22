"""Shop photo reader, step 4: things in front of a shop, from Grounding DINO boxes on its cuts (one JSON per cut).
A thing counts only when two photos from different spots show it at the same place along the front. "No" counts only when two
photos show the pavement in front of the wall free of cars and trams, and neither has even a weak box.

  python read_objects.py --work=<dir> --out=<objects.json> [--labels=<labels.json>]"""
import argparse, json, os
from PIL import Image

ASK = {  # question: labels that answer it, sure score, weak score, lowest and highest point of the box's bottom edge (m)
    'awning': (('awning', 'canopy'), .35, .28, 1.6, 6.5), 'bench': (('bench',), .4, .25, -1, .9),
    'terrace': (('table', 'chair'), .35, .25, -1, .9), 'plants': (('plant',), .35, .25, -1, 1.6), 'bikes': (('bicycle',), .4, .25, -1, .9)}
HIDES = ('car', 'van', 'truck', 'bus', 'tram')
def boxes(work, s, c):
    im = Image.open(f"{work}/cuts/{c['file']}"); w = s['wall']['s1'] - s['wall']['s0'] + 2 * s['marginM']; top = s['topM']; o = []
    found = json.load(open(f"{work}/objects/{c['file']}.json")); own = f"{work}/awnings/{c['file']}.json"
    if os.path.exists(own): found = [b for b in found if 'awning' not in b['label']] + json.load(open(own))
    for b in found:
        x0, y0, x1, y1 = b['box']; X = lambda v: v / im.width * w - s['marginM']; Z = lambda v: top - v / im.height * top
        o.append(dict(label=b['label'], score=b['score'], x0=X(x0), x1=X(x1), z0=Z(y1), z1=Z(y0)))
    return o
def answer(s, per, L, q):
    labs, sure, weak, lo, hi = ASK[q]; hits, clear = [], 0
    for v, bs in enumerate(per):
        mine = [b for b in bs if any(l in b['label'].split() for l in labs) and lo <= b['z0'] <= hi and min(b['x1'], L) - max(b['x0'], 0) > .5 * (b['x1'] - b['x0']) and b['x1'] - b['x0'] < L + 1.5 and (q != 'awning' or b['z1'] - b['z0'] < 2.4)]
        hits += [(v, b) for b in mine if b['score'] >= sure]
        hid = sum(max(0, min(b['x1'], L) - max(b['x0'], 0)) for b in bs if any(l in b['label'].split() for l in HIDES) and b['score'] >= .35 and (q != 'awning' or b['z1'] > 2.5))
        clear += not any(b['score'] >= weak for b in mine) and hid < .25 * L
    for v, b in hits:
        for u, c in hits:
            if u > v and min(b['x1'], c['x1']) - max(b['x0'], c['x0']) > .3 * min(b['x1'] - b['x0'], c['x1'] - c['x0']): return True, [round(max(0, b['x0']), 2), round(min(L, b['x1']), 2)]
    return (False, None) if clear >= 2 and not hits else (None, None)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--work', required=True); ap.add_argument('--out', required=True); ap.add_argument('--labels'); a = ap.parse_args()
    out = []
    for s in json.load(open(a.work + '/index.json')):
        cs = [c for c in s.get('cuts', []) if os.path.exists(f"{a.work}/objects/{c['file']}.json")]
        if not cs: continue
        # A shop can change hands between two drives (De Clercqstraat 48, June and July 2025): the newest date with two
        # photos speaks alone.
        for d in sorted({c['date'] for c in cs}, reverse=True):
            if sum(c['date'] == d for c in cs) >= 2: cs = [c for c in cs if c['date'] == d]; break
        per = [boxes(a.work, s, c) for c in cs]; L = s['wall']['s1'] - s['wall']['s0']; r = dict(pand=s['pand'], address=s['address'], photos=len(cs))
        for q in ASK: r[q], r[q + 'At'] = answer(s, per, L, q)
        out.append(r)
    json.dump(out, open(a.out, 'w'), indent=1)
    if a.labels:
        T = {(l['pand'], l['address']): l for l in json.load(open(a.labels))['shops']}
        for q in ASK:
            c = dict(yes_right=0, yes_wrong=0, no_right=0, no_wrong=0, none=0); bad = []
            for r in out:
                t = T[(r['pand'], r['address'])][q]
                if t is None: continue
                t = bool(t); g = r[q]
                if g is None: c['none'] += 1; continue
                c[('yes_' if g else 'no_') + ('right' if g == t else 'wrong')] += 1
                if g != t: bad.append(('saw ' if g else 'missed ') + r['address'])
            print(q, c, bad)
