"""One line a second of a recording: python table.py out.jsonl"""
import json, sys
run = game = None; last = -1
for line in open(sys.argv[1]):
    r = json.loads(line); d = r['data']
    if r['what'] == 'game' and isinstance(d, str): game = json.loads(d); continue
    if r['what'] == 'memory':
        if int(r['s']) == last: continue
        last = int(r['s']); g = game or {}; gl = g.get('gl') or {}
        print(f"{r['s']:5.1f}", ' '.join(f'{k[:4]}{v}' for k, v in d.items()), '|', g.get('at'), g.get('step'), 'ground', g.get('ground'), 'blocks', g.get('chunks'), 'geo', gl.get('geometries'), 'tex', gl.get('textures'), 'px', g.get('px'))
    else:
        if r['what'] == 'start': last = -1; game = None
        print(f"{r['s']:5.1f} ** {r['what']} {json.dumps(d)[:200]}")
