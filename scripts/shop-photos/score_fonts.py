"""Score match_font.py: kind of lettering (plain / serif / script) and the two colours, on signs whose text was read right.
  python score_fonts.py <labels.json> <fonts.json>... [-v]"""
import json, sys
from read_signs import contains
KIND = {'sans': 'plain', 'condensed': 'plain', 'serif': 'serif', 'slab': 'serif', 'script': 'script'}
v = '-v' in sys.argv; fs = [a for a in sys.argv[1:] if a != '-v']
L = {(s['pand'], s['address']): s for s in json.load(open(fs[0]))['shops']}; T = {}
for r in [r for f in fs[1:] for r in json.load(open(f))]:
    ok = [t for t in L[(r['pand'], r['address'])]['signs'] if max(contains(r['text'], t['text']), contains(t['text'], r['text'])) >= .7]
    if not ok: continue
    t = ok[0]; truth = dict(kind=KIND.get(t.get('style')), letters=t['letters'], board=t['board'])
    for k, w in truth.items():
        if w is None: continue
        g = r[k]; c = 'none' if g is None else 'right' if g == w else 'wrong'
        T.setdefault(k, dict(right=0, wrong=0, none=0))[c] += 1
        if v and c == 'wrong': print('WRONG', k, r['address'], r['text'], 'read', g, 'truth', w)
for k, c in T.items(): print(f"{k:8}", c, f"{100 * c['right'] / max(1, c['right'] + c['wrong']):.0f} % right when it answers")
