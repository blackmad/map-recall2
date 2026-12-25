"""Which way a waste container's opening looks in a photo, and whether one is there (lane street-realism, 2026-12-23): a simple
rule, taught on strips labelled by eye, over what a ready-made picture network (MobileNet v2, trained on ImageNet, Apache 2.0)
sees in the middle of a strip of read-bins.ts --containers.

    venv/bin/python -I scripts/street-life/container-model.py --test <labels dir>
    venv/bin/python -I scripts/street-life/container-model.py --teach <labels dir>   # writes container-rule.json
    venv/bin/python -I scripts/street-life/container-model.py                        # containers/<n>.jpg -> <n>.look.json

For each strip it writes [cos, sin, there] in percent: the opening's angle from the direction to the camera, counter-clockwise
from above, so 0 looks at the camera, 90 to the right of the photo and 180 away. The labels dir holds sheets of strips, six to a
row, and labels.json: {"<sheet>": {"<strip>": angle in degrees, or null without a container}}.
"""
import json, os, sys, zlib

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import numpy as np
import tensorflow as tf
from PIL import Image

BASE, RULE = 'artifacts/street-life/containers', 'scripts/street-life/container-rule.json'
STRIP_W, STRIP_H, SIZE = 250, 140, 192
BOX = (75, 40, 175, 140)  # the middle two metres
tf.config.threading.set_intra_op_parallelism_threads(2)
net = tf.keras.applications.MobileNetV2(input_shape=(SIZE, SIZE, 3), include_top=False, weights='imagenet')
net = tf.keras.Model(net.input, net.get_layer('block_13_expand_relu').output)


def seen(strips):
    batch = []
    for im in strips:
        a = np.asarray(im.crop(BOX).resize((SIZE, SIZE), Image.BICUBIC), np.float32)
        mid = np.median(a, (0, 1))
        batch.append(np.clip(a * (mid.mean() / np.maximum(mid, 8)) * (120 / max(20, mid.mean())), 0, 255))
    f = np.asarray(net(np.stack(batch) / 127.5 - 1, training=False))  # strip, 12, 12, channel
    return np.concatenate([f[:, r:r + 4, c:c + 3].mean((1, 2)) for r in (1, 4, 7) for c in (2, 5, 7)], 1)


def taught(a, y):
    mid, spread = a.mean(0), (a.std(0) + 1e-3) * np.sqrt(a.shape[1])
    a, base = (a - mid) / spread, y.mean(0)
    w = np.linalg.solve(a @ a.T + 0.1 * np.eye(len(a)), y - base)
    flat = (a.T @ w) / spread[:, None]
    return flat, base - mid @ flat


def cut(sheet, i, row=1):
    return sheet.crop((i % row * STRIP_W, i // row * STRIP_H, i % row * STRIP_W + STRIP_W, i // row * STRIP_H + STRIP_H))


if '--test' in sys.argv or '--teach' in sys.argv:
    where, ims, y, name = sys.argv[-1], [], [], []
    for sheet, l in json.load(open(f'{where}/labels.json')).items():
        s = Image.open(f'{where}/{sheet}.png').convert('RGB')
        for i, a in l.items():
            ims.append(cut(s, int(i), 6))
            y.append([0, 0, 0] if a is None else [np.cos(np.radians(a)), np.sin(np.radians(a)), 1])
            name.append(f'{sheet}/{i}')
    n, y = len(ims), np.array(y)
    ims += [im.transpose(Image.FLIP_LEFT_RIGHT) for im in ims]  # mirrored strips count too
    x, y = np.concatenate([seen(ims[i:i + 10]) for i in range(0, 2 * n, 10)]), np.concatenate([y, y * [1, -1, 1]])
    if '--teach' in sys.argv:
        flat, base = taught(x, y)
        json.dump({'base': [round(float(v), 5) for v in base], 'flat': [[float(f'{v:.4g}') for v in r] for r in flat.T]}, open(RULE, 'w'), separators=(',', ':'))
    else:
        fold, p = np.tile([zlib.crc32(k.encode()) % 8 for k in name], 2), np.zeros(y.shape)
        for f in range(8):
            flat, base = taught(x[fold != f], y[fold != f])
            p[fold == f] = x[fold == f] @ flat + base
        p, y = p[:n], y[:n]
        there = y[:, 2] > 0
        off = np.abs((np.degrees(np.arctan2(p[:, 1], p[:, 0]) - np.arctan2(y[:, 1], y[:, 0])) + 180) % 360 - 180)
        firm = there & (np.hypot(p[:, 0], p[:, 1]) > 0.4)
        print(n, 'strips;', 'within 45 degrees', round(100 * (off[there] < 45).mean()), '% of all,', round(100 * (off[firm] < 45).mean()), '% of the', firm.sum(), 'firm ones')
        print('there', np.sort(p[there, 2])[:8].round(2), 'not there', np.sort(p[~there, 2]).round(2))
        print([(name[i], round(float(off[i]))) for i in np.where(there & (off > 45))[0]])
else:
    rule = json.load(open(RULE))
    flat, base = np.array(rule['flat']).T, np.array(rule['base'])
    for n in sorted(n for n in os.listdir(BASE) if n.endswith('.json') and n[:3] + '.jpg' in os.listdir(BASE) and n.count('.') == 1):
        out = f'{BASE}/{n[:-5]}.look.json'
        if os.path.exists(out):
            continue
        s = Image.open(f'{BASE}/{n[:-5]}.jpg').convert('RGB')
        ims = [cut(s, i) for i in range(s.height // STRIP_H)]
        p = np.concatenate([seen(ims[i:i + 10]) @ flat + base for i in range(0, len(ims), 10)])
        with open(out, 'w') as f:
            json.dump([[int(round(100 * float(v))) for v in r] for r in p], f, separators=(',', ':'))
        print(n, len(ims), flush=True)
