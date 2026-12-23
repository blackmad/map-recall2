"""Where in a photo a waste bin stands (lane street-realism, 2026-12-23): a simple rule, taught on strips labelled by eye, over
what a ready-made picture network (MobileNet v2, trained on ImageNet, Apache 2.0) sees along the strip.

    venv/bin/python -I scripts/street-life/bin-model.py --test <labels dir>
    venv/bin/python -I scripts/street-life/bin-model.py --teach <labels dir>    # writes scripts/street-life/bin-rule.json
    venv/bin/python -I scripts/street-life/bin-model.py [--shard 0/2]           # bins/<n>.jpg -> bins/<n>.sure.json

A strip (read-bins.ts) is STRIP_W by STRIP_H, 50 pixels a metre at the distance of the recorded place, that place in the
middle, one below the other. For each it writes how sure it is, in percent, at every STEP_M from -2.5 m to 2.5 m.
The labels dir holds sheets of strips, six to a row, and labels.json: {"<sheet>": {"<strip>": pixel of the bin or null}}.
"""
import json, os, sys, zlib

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import numpy as np
import tensorflow as tf
from PIL import Image

BASE, RULE, LAYER = 'artifacts/street-life/bins', 'scripts/street-life/bin-rule.json', 'block_13_expand_relu'
STRIP_W, STRIP_H, FOOT, UP, CELL = 250, 140, 90, 192, 16  # the lowest 90 pixels, 1.8 m, count
WIDE = round(STRIP_W * UP / FOOT / 32) * 32
SCALE = WIDE / STRIP_W
one = tf.config.threading.set_intra_op_parallelism_threads
one(2)
net = tf.keras.applications.MobileNetV2(input_shape=(UP, WIDE, 3), include_top=False, weights='imagenet')
net = tf.keras.Model(net.input, net.get_layer(LAYER).output)
COLS = range(3, WIDE // CELL - 3)
AT = np.array([(c + 0.5) * CELL / SCALE for c in COLS])  # pixels in the strip


def seen(strips):
    batch = []
    for im in strips:
        a = np.asarray(im.crop((0, STRIP_H - FOOT, STRIP_W, STRIP_H)).resize((WIDE, UP), Image.BICUBIC), np.float32)
        mid = np.median(a, (0, 1))
        batch.append(np.clip(a * (mid.mean() / np.maximum(mid, 8)) * (120 / max(20, mid.mean())), 0, 255))
    f = np.asarray(net(np.stack(batch) / 127.5 - 1, training=False))
    rows = np.stack([q.mean(1) for q in np.array_split(f, 3, 1)], 2)  # strip, column, third, channel
    return np.stack([np.concatenate([rows[:, c - 1:c + 2].mean(1).reshape(len(f), -1), ((rows[:, c - 3:c - 1].mean(1) + rows[:, c + 2:c + 4].mean(1)) / 2).reshape(len(f), -1)], 1) for c in COLS], 1)


def taught(a, y):
    mid, spread = a.mean(0), (a.std(0) + 1e-3) * np.sqrt(a.shape[1])
    a = (a - mid) / spread
    weight = np.where(y == 1, len(y) / 2 / max(1, y.sum()), len(y) / 2 / max(1, (1 - y).sum()))
    w = np.linalg.solve(a @ a.T + 1 + 0.3 * np.diag(1 / weight), y * 2.0 - 1)
    flat = (a.T @ w) / spread / 2
    return flat, float(w.sum() / 2 + 0.5 - mid @ flat)


if '--test' in sys.argv or '--teach' in sys.argv:
    where = sys.argv[-1]
    ims, bins, name = [], [], []
    for sheet, l in json.load(open(f'{where}/labels.json')).items():
        s = Image.open(f'{where}/{sheet}.png').convert('RGB')
        for i, b in l.items():
            i = int(i)
            ims.append(s.crop((i % 6 * STRIP_W, i // 6 * STRIP_H, i % 6 * STRIP_W + STRIP_W, i // 6 * STRIP_H + STRIP_H)))
            bins.append(-999 if b is None else b)
            name.append(f'{sheet}/{i}')
    # Mirrored strips count too.
    flip = [im.transpose(Image.FLIP_LEFT_RIGHT) for im in ims]
    x = np.concatenate([seen((ims + flip)[i:i + 16]) for i in range(0, 2 * len(ims), 16)])
    b = np.array(bins + [v if v < 0 else STRIP_W - v for v in bins])
    d = np.abs(AT[None] - b[:, None])
    y = np.where(d <= 7, 1, np.where(d >= 20, 0, -1))
    fold = np.tile([zlib.crc32(n.encode()) % 6 for n in name], 2)
    if '--teach' in sys.argv:
        flat, base = taught(x[y >= 0], y[y >= 0])
        json.dump({'base': round(base, 5), 'flat': [float(f'{v:.4g}') for v in flat]}, open(RULE, 'w'), separators=(',', ':'))
    else:
        p = np.zeros(y.shape)
        for f in range(6):
            t = (y >= 0) & (fold != f)[:, None]
            flat, base = taught(x[t], y[t])
            p[fold == f] = x[fold == f] @ flat + base
        n = len(ims)
        top, off = p[:n].max(1), np.abs(AT[p[:n].argmax(1)] - b[:n])
        print(n, 'strips,', (b[:n] > 0).sum(), 'with a bin')
        for t in (0.4, 0.5, 0.6, 0.7, 0.8):
            k = top > t
            print(f'over {t}: {k.sum()} strips, {100 * (off[k] <= 16).mean():.0f} % in the right place, {100 * (off[k] <= 16).sum() / (b[:n] > 0).sum():.0f} % of the bins')
else:
    rule = json.load(open(RULE))
    flat, base = np.array(rule['flat']), rule['base']
    mine, of = map(int, sys.argv[sys.argv.index('--shard') + 1].split('/')) if '--shard' in sys.argv else (0, 1)
    for k, n in enumerate(sorted(n for n in os.listdir(BASE) if n.endswith('.jpg'))):
        out = f'{BASE}/{n[:-4]}.sure.json'
        if k % of != mine or os.path.exists(out):
            continue
        s = Image.open(f'{BASE}/{n}').convert('RGB')
        ims = [s.crop((0, i * STRIP_H, STRIP_W, (i + 1) * STRIP_H)) for i in range(s.height // STRIP_H)]
        p = np.concatenate([seen(ims[i:i + 20]) @ flat + base for i in range(0, len(ims), 20)])
        with open(out, 'w') as f:
            json.dump({'at': [round(float(v) / 50 - STRIP_W / 100, 3) for v in AT], 'sure': [[int(min(100, max(0, round(100 * v)))) for v in r] for r in p]}, f, separators=(',', ':'))
        print(n, len(ims), flush=True)
