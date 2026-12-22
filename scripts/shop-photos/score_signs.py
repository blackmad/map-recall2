"""Score read_signs.py against the hand labels: per question, right / wrong / no answer. python score_signs.py <signs.json> <labels.json>"""
import json, sys
from read_signs import contains, like
signs = {s['pand']: s for s in json.load(open(sys.argv[1]))}; labels = json.load(open(sys.argv[2]))['shops']; verbose = '-v' in sys.argv
T = {}
def add(q, r, why=''):
    T.setdefault(q, dict(right=0, wrong=0, none=0))[r] += 1
    if verbose and r == 'wrong': print('WRONG', q, '|', why)
hit = lambda t, truth: max(like(t, truth), contains(truth, t), contains(t, truth) if len(t) > 4 else 0)
for l in labels:
    s = signs[l['pand']]; two = s['photos'] >= 2; tag = '' if two else ' (one photo only)'
    m = s['main']
    if l['signs'] or m:
        if not m: add('main sign text' + tag, 'none')
        else:
            t = max(l['signs'], key=lambda t: hit(m['text'], t['text']), default=None); ok = t and hit(m['text'], t['text']) >= .8
            add('main sign text' + tag, 'right' if ok else 'wrong', f"{l['address']}: read {m['text']!r}, truth {[t['text'] for t in l['signs']]}")
            if ok:
                add('its height (0.3 m)', 'right' if abs(m['z'] - t['z']) <= .3 else 'wrong', f"{l['address']} {m['text']} z {m['z']} truth {t['z']}")
                add('its place along the front (0.5 m)', 'right' if abs(m['x'] - t['x']) <= .5 else 'wrong', f"{l['address']} {m['text']} x {m['x']} truth {t['x']}")
                for k, q in (('letters', 'letter colour'), ('board', 'board colour')):
                    if t[k]: add(q, 'none' if not m[k] else 'right' if m[k] == t[k] else 'wrong', f"{l['address']} {m['text']} {k} {m[k]} truth {t[k]}")
    for n, r in s['names'].items():
        n2 = n.lstrip('@').replace('-', ' '); on = max(l['signs'], key=lambda t: max(contains(n2, t['text']), contains(t['text'], n2)), default=None)
        shown = on is not None and max(contains(n2, on['text']), contains(on['text'], n2)) >= .8
        if shown: add('known name found' + tag, 'right' if r['seen'] else 'none')
        elif r['seen']: add('known name found' + tag, 'wrong', f"{l['address']} {n} at x {r['x']} z {r['z']}, not in the labels")
for q, t in T.items():
    a = t['right'] + t['wrong']; print(f"{q:42s} right {t['right']:3d}  wrong {t['wrong']:2d}  no answer {t['none']:2d}   {100 * t['right'] / a if a else 0:5.0f} % right when it answers")
