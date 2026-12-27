"""Groups of sister houses out of search.py's pairs (scripts/twins/README.md for the two limits).

    venv/bin/python scripts/twins/groups.py <facts.json> <pairs.json> <groups.json>

Writes [{"ids": [...], "mirror": [0, 1, ...]}], the largest first; mirror is against the first house, the one most others look like.
"""
import collections, json, math, sys

facts_file, pairs_file, out = sys.argv[1:4]
SURE, LIKELY, NEAR_M, HEIGHT_M, WIDTH_M = 0.36, 0.24, 60, 0.35, 0.2
facts, near = json.load(open(facts_file)), collections.defaultdict(dict)
for score, mirrored, a, b in json.load(open(pairs_file)):
    p, q = facts[a], facts[b]
    if score >= SURE or (score >= LIKELY and math.hypot(p['x'] - q['x'], p['y'] - q['y']) < NEAR_M and abs(p['h'] - q['h']) < HEIGHT_M and abs(p['s'] - q['s']) < WIDTH_M):
        near[a][b] = near[b][a] = (score, mirrored)
left, groups = set(near), []
while left:
    first = max(left, key=lambda i: (len(near[i].keys() & left), i))
    rest = sorted(near[first].keys() & left, key=lambda j: -near[first][j][0])
    if not rest:
        break
    left -= {first, *rest}
    groups.append({'ids': [first, *rest], 'mirror': [0, *(near[first][j][1] for j in rest)]})
groups.sort(key=lambda g: -len(g['ids']))
json.dump(groups, open(out, 'w'))
print(len(groups), 'groups,', sum(len(g['ids']) for g in groups), 'houses')
