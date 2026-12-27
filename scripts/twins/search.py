"""Houses of one design among the fronts of features.py (scripts/twins/README.md).

    venv/bin/python scripts/twins/search.py <facts.json> <feature dir> <pairs.json> [--only=<ids.json>]

`facts.json`: {pand: {"h": height, "s": width, "yr": year, "x", "y": place in metres}}. Writes [score, mirrored, pand, pand] for every pair over KEEP, the best first.
`--only`: only pairs with at least one of these houses.

The score is the mean likeness of the two fronts' cells (0.4 m of wall each) with the pavement under both, from 3.6 m up,
because shops change, to just over the register's height, at the best of a few small shifts. The channels are whitened over
the city's own fronts: what every brick front has in common then no longer counts. What a score is worth: README.md.
"""
import json, os, sys

os.environ['OPENBLAS_NUM_THREADS'] = '1'
from multiprocessing import Pool
import numpy as np

facts_file, folder, out = sys.argv[1:4]
only = next((set(json.load(open(a[7:]))) for a in sys.argv if a.startswith('--only=')), None)
CELL_M, GROUND, OVER_M, LEAST_ROWS = 0.4, 9, 1.5, 8
CHANNELS, WIDTH_CELLS, HEIGHT_M, NEAREST, KEEP = 128, 1, 1.5, 40, 0.24
NEAR_M = 60  # neighbours are always compared
facts = json.load(open(facts_file))
ids = sorted(f[:-4] for f in os.listdir(folder) if f.endswith('.npy') and f[:-4] in facts)
raw = lambda i: np.load(f'{folder}/{i}.npy').astype(np.float32)

sample = np.concatenate([a.reshape(-1, a.shape[-1])[::23] for a in map(raw, ids[::max(1, len(ids) // 1500)])])
mean, spread = sample.mean(0), sample.std(0) + 1e-6
values, vectors = np.linalg.eigh(np.cov(((sample - mean) / spread).T))
whiten = vectors[:, -CHANNELS:] / np.sqrt(values[-CHANNELS:] + 0.1)


def cells(i):
    """Upper floors, the row next to the shops first, every cell of length one; and a coarse summary of them."""
    a = ((raw(i) - mean) / spread @ whiten)[::-1]
    a = a[GROUND:max(min(len(a), int((facts[i]['h'] + OVER_M) / CELL_M)), GROUND + LEAST_ROWS)]
    if len(a) < LEAST_ROWS:
        return None
    a = a / np.linalg.norm(a, axis=-1, keepdims=True)
    blocks = [b.mean((0, 1)) for r in np.array_split(a, 5) for b in np.array_split(r, 3, axis=1)]
    return a.astype(np.float16), np.stack(blocks)


def likeness(a, b):
    best = -1.0
    for dx in (-1, 0, 1):
        for dy in (-2, -1, 0, 1, 2):
            p, q = a[max(0, dy):, max(0, dx):], b[max(0, -dy):, max(0, -dx):]
            h, w = min(len(p), len(q)), min(p.shape[1], q.shape[1])
            if h >= LEAST_ROWS and w >= 4:
                best = max(best, float(np.vdot(p[:h, :w], q[:h, :w])) / (h * w))
    return best


with Pool(4) as pool:
    made = pool.map(cells, ids, chunksize=32)
ids, made = zip(*[(i, m) for i, m in zip(ids, made) if m is not None])
full = [m[0] for m in made]
flat = lambda b: (lambda v: v / np.linalg.norm(v))(b.reshape(-1))
plain = np.stack([flat(m[1]) for m in made])
turned = np.stack([flat(m[1].reshape(5, 3, -1)[:, ::-1]) for m in made])
width = np.array([a.shape[1] for a in full])
height = np.array([facts[i]['h'] for i in ids])
place = np.array([[facts[i]['x'], facts[i]['y']] for i in ids])
print(len(ids), 'fronts')


def twins(k):
    if only and ids[k] not in only:
        return []
    rest = np.flatnonzero((np.abs(width - width[k]) <= WIDTH_CELLS) & (np.abs(height - height[k]) <= HEIGHT_M))
    rest = rest[rest != k]
    near = np.maximum(plain[rest] @ plain[k], turned[rest] @ plain[k])
    found, own = [], full[k].astype(np.float32)
    close = rest[np.hypot(*(place[rest] - place[k]).T) < NEAR_M]
    for j in {*rest[np.argsort(-near)[:NEAREST]].tolist(), *close.tolist()}:
        other = full[j].astype(np.float32)
        same, mirrored = likeness(own, other), likeness(own, other[:, ::-1])
        if max(same, mirrored) >= KEEP:
            found.append((round(max(same, mirrored), 3), int(mirrored > same), *sorted((ids[k], ids[j]))))
    return found


with Pool(4) as pool:
    pairs = sorted({p for r in pool.imap_unordered(twins, range(len(ids)), chunksize=16) for p in r}, reverse=True)
json.dump(pairs, open(out, 'w'))
print(len(pairs), 'pairs')
