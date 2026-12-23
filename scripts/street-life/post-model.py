"""Which finds of read-posts.ts are Amsterdammertjes (lane street-realism, 2026-12-23): a simple rule, taught on finds labelled
by eye, over what a ready-made picture network (MobileNet v2, trained on ImageNet, Apache 2.0) sees in each cut-out.

    python3 -m venv venv && venv/bin/pip install tensorflow-cpu pillow
    venv/bin/python -I scripts/street-life/post-model.py --test <labels dir>
    venv/bin/python -I scripts/street-life/post-model.py --teach <labels dir>   # writes scripts/street-life/post-rule.json
    venv/bin/python -I scripts/street-life/post-model.py [--again] [--watch]    # writes posts/<cell>.sure.json, percent per find
    venv/bin/python -I scripts/street-life/post-model.py --teach-kinds <labels dir>   # writes scripts/street-life/post-kinds.json
    venv/bin/python -I scripts/street-life/post-model.py --kinds [--again]      # writes posts/<cell>.kinds.json, [percent, kind] per find

The labels dir holds readings and labels.json: {"<cell>": {"yes": [find, ...], "no": [find, ...]}}. Every find comes with two cut-outs, each looked at alone;
its score is their mean, 50 the middle. The later city has other posts than the Amsterdammertje: --kinds asks a rule "is it a post at all" and one rule a
kind (streetPosts/extract.ts POST_KINDS), taught on kinds.json, {"<cell>": {"<kind>" or "no": [find, ...]}}, whose cells are read from the readings. --test holds one in five finds back, five times over, and prints how often it is right.
"""
import json, os, subprocess, sys, time, zlib

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import numpy as np
import tensorflow as tf
from PIL import Image

KINDS, KIND_RULES = ('amsterdammertje', 'tube', 'capped', 'stout', 'pillar', 'steel', 'dark'), 'scripts/street-life/post-kinds.json'
RULE, BASE = 'scripts/street-life/post-rule.json', 'artifacts/street-life/posts'
W, H, COLUMNS, UP, LAYER, SOFT = 36, 64, 20, 3, 'block_13_expand_relu', 0.3  # the first three as in read-posts.ts
seen = tf.keras.applications.MobileNetV2(input_shape=(H * UP, W * UP + 4, 3), include_top=False, weights='imagenet')
seen = tf.keras.Model(seen.input, seen.get_layer(LAYER).output)


def features(cell, finds=None, base=BASE):
    """Two rows per find: the middle columns and the sides, in thirds of the height."""
    n = len(json.load(open(f'{base}/{cell}.json'))['places'])
    sheet, out, batch = Image.open(f'{base}/{cell}.png').convert('RGB'), [], []

    def flush():
        f = np.asarray(seen(np.pad(np.stack(batch), ((0, 0), (0, 0), (2, 2), (0, 0)), mode='edge') / 127.5 - 1, training=False))
        w = f.shape[2]
        a, b = w // 3, w - w // 3
        out.append(np.concatenate([np.concatenate([q[:, :, a:b].mean((1, 2)), (q[:, :, :a].mean((1, 2)) + q[:, :, b:].mean((1, 2))) / 2], 1) for q in np.array_split(f, 3, 1)], 1))
        batch.clear()

    for i in range(n) if finds is None else finds:
        for k in (0, 1):
            x, y = i % COLUMNS * W * 2 + k * W, i // COLUMNS * H
            cut = np.asarray(sheet.crop((x, y, x + W, y + H)).resize((W * UP, H * UP), Image.BICUBIC), np.float32)
            # Each by its own light: the middle of the cut-out is paving, which is grey.
            mid = np.median(cut, (0, 1))
            batch.append(np.clip(cut * (mid.mean() / np.maximum(mid, 8)) * (120 / max(20, mid.mean())), 0, 255))
        if len(batch) >= 64:
            flush()
    if batch:
        flush()
    return np.concatenate(out) if out else np.zeros((0, 1))


def taught(a, y):
    """A straight rule (ridge) from features to -1 or 1."""
    mid, spread = a.mean(0), (a.std(0) + 1e-3) * np.sqrt(a.shape[1])
    a = (a - mid) / spread
    w = np.linalg.solve(a @ a.T + 1 + SOFT * np.eye(len(a)), np.repeat(y, 2) * 2.0 - 1)
    flat = (a.T @ w) / spread / 2
    return flat, float(w.sum() / 2 + 0.5 - mid @ flat)


def sure(q, rule):
    return (q @ rule[0] + rule[1]).reshape(-1, 2).mean(1)


if '--teach-kinds' in sys.argv:
    xs, ys = [], []
    for cell, l in json.load(open(f'{sys.argv[-1]}/kinds.json')).items():
        for word, finds in l.items():
            xs.append(features(cell, finds))
            ys += [word] * len(finds)
    x, y = np.concatenate(xs), np.array(ys)
    rules = {k: taught(x, (y == k) if k != 'post' else (y != 'no')) for k in ('post', *KINDS)}
    json.dump({k: {'base': round(b, 5), 'flat': [float(f'{v:.3g}') for v in f]} for k, (f, b) in rules.items()}, open(KIND_RULES, 'w'), separators=(',', ':'))
    sys.exit()
if '--kinds' in sys.argv:
    rules = {k: (np.array(r['flat']), r['base']) for k, r in json.load(open(KIND_RULES)).items()}
    for cell in sorted(n[:-5] for n in os.listdir(BASE) if n.endswith('.json') and n.count('.') == 1):
        if '--again' not in sys.argv and os.path.exists(f'{BASE}/{cell}.kinds.json'):
            continue
        q = features(cell)
        out = []
        if len(q):
            post, by = sure(q, rules['post']), np.stack([sure(q, rules[k]) for k in KINDS], 1)
            out = [[int(min(100, max(0, round(100 * float(p))))), KINDS[int(b.argmax())]] for p, b in zip(post, by)]
        with open(f'{BASE}/{cell}.kinds.json', 'w') as f:
            json.dump(out, f, separators=(',', ':'))
        print(cell, len(out), 'finds,', sum(p > 60 for p, _ in out), 'posts', flush=True)
    sys.exit()
if '--test' in sys.argv or '--teach' in sys.argv:
    where, xs, ys, names = sys.argv[-1], [], [], []
    for cell, l in json.load(open(f'{where}/labels.json')).items():
        for word, v in (('yes', 1), ('no', 0)):
            xs.append(features(cell, l[word], where))
            ys += [v] * len(l[word])
            names += [(cell, i) for i in l[word]]
    x, y = np.concatenate(xs), np.array(ys)
    if '--teach' in sys.argv:
        flat, base = taught(x, y)
        json.dump({'base': round(base, 5), 'flat': [float(f'{v:.4g}') for v in flat]}, open(RULE, 'w'), separators=(',', ':'))
        sys.exit()
    fold, p = np.array([zlib.crc32(str(n).encode()) % 5 for n in names]), np.zeros(len(y))
    for f in range(5):
        p[fold == f] = sure(x[np.repeat(fold == f, 2)], taught(x[np.repeat(fold != f, 2)], y[fold != f]))
    print(len(y), 'finds,', int(y.sum()), 'bollards')
    for t in (0.4, 0.5, 0.6, 0.7, 0.8):
        k = p > t
        print(f'over {t}: {k.sum()} kept, {100 * y[k].mean():.0f} % right, {100 * y[k].sum() / y.sum():.0f} % of the bollards')
    print('worst', [(*names[i], round(float(p[i]), 2)) for i in np.argsort(-np.abs(p - y))[:14]])
    sys.exit()
rule = json.load(open(RULE))
rule = np.array(rule['flat']), rule['base']
while True:
    todo = [n[:-5] for n in sorted(os.listdir(BASE)) if n.endswith('.json') and not n.endswith('.sure.json') and ('--again' in sys.argv or not os.path.exists(f'{BASE}/{n[:-5]}.sure.json'))]
    for cell in todo:
        s = sure(features(cell), rule) if json.load(open(f'{BASE}/{cell}.json'))['places'] else np.zeros(0)
        with open(f'{BASE}/{cell}.sure.json', 'w') as f:
            json.dump([int(min(100, max(0, round(100 * float(v))))) for v in s], f)
        print(cell, len(s), 'finds,', int((s > 0.6).sum()), 'bollards', flush=True)
    if '--watch' not in sys.argv or (not todo and subprocess.run(['pgrep', '-f', 'read-posts.ts'], capture_output=True).returncode):
        break
    if not todo:
        time.sleep(20)
