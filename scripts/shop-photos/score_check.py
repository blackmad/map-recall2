"""Score the 200-shop check: python score_check.py <index> <labels.json> <signs.json> <fonts.json>... [-v]"""
import json, sys
from read_signs import contains, like
v = '-v' in sys.argv; a = [x for x in sys.argv[1:] if x != '-v']
L = {s['pand']: s for s in json.load(open(a[0]))['shops']}; F = {r['pand']: r for f in a[2:] for r in json.load(open(f))}; T = {}
hit = lambda t, u: max(like(t, u), contains(u, t), contains(t, u) if len(t) > 4 else 0)
def add(q, r, why=''):
    T.setdefault(q, dict(right=0, wrong=0, none=0))[r] += 1
    if v and r == 'wrong': print('WRONG', q, '|', why)
for s in json.load(open(a[1])):
    l = L[s['pand']]; m = s['main']; at = f"#{l['n']} {l['address']}"
    for n, r in s['names'].items():
        n2 = n.lstrip('@').replace('-', ' '); on = any(max(contains(n2, t['text']), contains(t['text'], n2)) >= .8 for t in l['signs'])
        if r['seen']: add('known name', 'right' if on else 'wrong', f"{at} {n}, by eye {[t['text'] for t in l['signs']]}")
        elif on: add('known name', 'none')
    if not m:
        if l['signs']: add('sign text', 'none')
        continue
    ok = [t for t in l['signs'] if hit(m['text'], t['text']) >= .8]; add('sign text', 'right' if ok else 'wrong', f"{at} read {m['text']!r}, by eye {[t['text'] for t in l['signs']]}")
    if not ok: continue
    t = min(ok, key=lambda t: abs(t['z'] - m['z'])); add('height', 'right' if abs(t['z'] - m['z']) <= .3 else 'wrong', f"{at} {m['text']} read {m['z']} by eye {t['z']}")
    f = F.get(s['pand']) or {}
    # The lettering program may take one line of a sign: compare with the label that line belongs to.
    g = [t for t in ok if f.get('text') and hit(f['text'], t['text']) >= .7]; t = min(g or [t], key=lambda t: abs(t['z'] - m['z']))
    for q, k in (('kind', 'kind'), ('letters', 'letters')):
        if t[k]: add(q, 'none' if not f.get(k) else 'right' if f[k] == t[k] else 'wrong', f"{at} {f.get('text')} read {f.get(k)} by eye {t[k]}")
for q, c in T.items(): n = c['right'] + c['wrong']; print(f"{q:12} right {c['right']:3}  wrong {c['wrong']:2}  no answer {c['none']:3}   {100 * c['right'] / max(1, n):.1f} %")
