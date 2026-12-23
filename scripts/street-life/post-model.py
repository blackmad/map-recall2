"""Which finds of read-posts.ts are Amsterdammertjes (lane street-realism, 2026-12-23): a simple rule, taught on finds labelled
by eye, over what a ready-made picture network (MobileNet v2, trained on ImageNet, Apache 2.0) sees in each cut-out.

    python3 -m venv venv && venv/bin/pip install tensorflow-cpu pillow
    venv/bin/python -I scripts/street-life/post-model.py --test     # labels in scripts/street-life/post-labels.json
    venv/bin/python -I scripts/street-life/post-model.py [--again]  # writes posts/<cell>.sure.json, percent per find

A label file is {"<cell>": {"yes": [find, ...], "no": [find, ...]}}. Every find comes with two cut-outs, each looked at alone;
its score is their mean, 50 the middle. --test holds one in five finds back, five times over, and prints how often it is right.
"""
import json, os, sys, zlib

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import numpy as np
import tensorflow as tf
from PIL import Image

HERE, BASE = 'scripts/street-life', 'artifacts/street-life/posts'
W, H, COLUMNS, UP, LAYER, SOFT = 36, 64, 20, 3, 'block_13_expand_relu', 0.3  # the first three as in read-posts.ts
seen = tf.keras.applications.MobileNetV2(input_shape=(H * UP, W * UP + 4, 3), include_top=False, weights='imagenet')
seen = tf.keras.Model(seen.input, seen.get_layer(LAYER).output)


def features(cell, finds=None):
    """Two rows per find: the middle columns and the sides, in thirds of the height."""
    n = len(json.load(open(f'{BASE}/{cell}.json'))['places'])
    sheet, out, batch = Image.open(f'{BASE}/{cell}.png').convert('RGB'), [], []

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
    flat, base = a.T @ w, w.sum()
    return lambda q: (((q - mid) / spread @ flat + base).reshape(-1, 2).mean(1) + 1) / 2


labels, xs, ys, names = json.load(open(f'{HERE}/post-labels.json')), [], [], []
for cell, l in labels.items():
    for word, v in (('yes', 1), ('no', 0)):
        xs.append(features(cell, l[word]))
        ys += [v] * len(l[word])
        names += [(cell, i) for i in l[word]]
x, y = np.concatenate(xs), np.array(ys)
if '--test' in sys.argv:
    fold, p = np.array([zlib.crc32(str(n).encode()) % 5 for n in names]), np.zeros(len(y))
    for f in range(5):
        p[fold == f] = taught(x[np.repeat(fold != f, 2)], y[fold != f])(x[np.repeat(fold == f, 2)])
    print(len(y), 'finds,', int(y.sum()), 'bollards')
    for t in (0.4, 0.5, 0.6, 0.7, 0.8):
        k = p > t
        print(f'over {t}: {k.sum()} kept, {100 * y[k].mean():.0f} % right, {100 * y[k].sum() / y.sum():.0f} % of the bollards')
    print('worst', [(*names[i], round(float(p[i]), 2)) for i in np.argsort(-np.abs(p - y))[:14]])
else:
    rule = taught(x, y)
    for name in sorted(os.listdir(BASE)):
        cell = name[:-5]
        if not name.endswith('.json') or name.endswith('.sure.json') or ('--again' not in sys.argv and os.path.exists(f'{BASE}/{cell}.sure.json')):
            continue
        s = rule(features(cell)) if json.load(open(f'{BASE}/{name}'))['places'] else np.zeros(0)
        with open(f'{BASE}/{cell}.sure.json', 'w') as f:
            json.dump([int(min(100, max(0, round(100 * float(v))))) for v in s], f)
        print(cell, len(s), 'finds,', int((s > 0.6).sum()), 'bollards', flush=True)
