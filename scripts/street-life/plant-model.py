"""Which finds of read-fronts.ts are plants, by a small free picture model (lane street-realism, 2026-12-23).

    python3 -m venv venv && venv/bin/pip install tensorflow-cpu pillow
    curl -s https://storage.googleapis.com/download.tensorflow.org/models/deeplabv3_mnv2_ade20k_train_2018_12_03.tar.gz | tar xz -C <dir>
    venv/bin/python -I scripts/street-life/plant-model.py <dir>/deeplabv3_mnv2_ade20k_train_2018_12_03/frozen_inference_graph.pb [--watch] [--shard 0/3]

The model (DeepLab v3 on MobileNet, trained on ADE20K, Apache 2.0) names every spot of a photo. For each cell of
artifacts/street-life/front-masks it writes front-plants/<cell>.json: per front, per plant, per square of leaves how sure
it is, in percent, that it is a tree, a plant, grass or flowers (-1 where no picture was taken), and the squares [column,
row] below it that are plant too: a shrub stands before the wall, so two photos never agree on its foot. Against 103 finds labelled
by eye, "at least 30 % sure" is right 94 times in 100 and keeps 83 % of the real plants; colour alone was right 74 times.
--watch goes on until the readers stop. Views are deleted once read.
"""
import json, os, shutil, subprocess, sys, time, zlib

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import numpy as np
import tensorflow as tf
from PIL import Image

BASE = 'artifacts/street-life'
PLANTS = [5, 10, 18, 67, 73]  # tree, grass, plant, flower, palm
DOWN = 50
CELL_M, PER_M, VIEW_W, VIEW_H, STEP = 0.25, 32, 256, 208, 4  # as in read-fronts.ts; the model answers for every 4th pixel

graph = tf.Graph()
with graph.as_default():
    definition = tf.compat.v1.GraphDef()
    with open(sys.argv[1], 'rb') as f:
        definition.ParseFromString(f.read())
    tf.import_graph_def(definition, name='')
session = tf.compat.v1.Session(graph=graph, config=tf.compat.v1.ConfigProto(intra_op_parallelism_threads=1 if '--shard' in sys.argv else 2, inter_op_parallelism_threads=1))


def sure(path):
    picture = np.asarray(Image.open(path).convert('RGB'))
    logits = session.run('ResizeBilinear_1:0', {'ImageTensor:0': picture[None]})[0]
    e = np.exp(logits - logits.max(-1, keepdims=True))
    return e[..., PLANTS].sum(-1) / e.sum(-1)


def square(front, views, u, z):
    view = next((v for v in front['views'] if v[2] <= u <= v[3]), None)
    if view is None:
        return -1
    n, mid = view[0], view[1]
    x = ((u * CELL_M - mid) * PER_M + VIEW_W / 2 + (n & 1) * VIEW_W) / STEP
    y = (VIEW_H - (z + 1) * CELL_M * PER_M + (n >> 1 & 1) * VIEW_W) / STEP
    d = CELL_M * PER_M / STEP
    patch = views[n >> 2][max(0, round(y)):round(y + d), max(0, round(x)):round(x + d)]
    return round(100 * float(patch.mean())) if patch.size else -1


def read(key):
    with open(f'{BASE}/front-masks/{key}.json') as f:
        fronts = json.load(f)['fronts']
    where = f'{BASE}/front-views/{key}'
    views = [sure(f'{where}/{n}') for n in sorted(os.listdir(where))]
    out = []
    for front in fronts:
        plants = []
        for plant in front['plants']:
            row, lowest, down = [], {}, []
            for u, z, *_ in plant:
                lowest[u] = min(z, lowest.get(u, z))
                row.append(square(front, views, u, z))
            for u, z in lowest.items():
                while z > 0 and square(front, views, u, z - 1) >= DOWN:
                    z -= 1
                    down.append([u, z])
            plants.append([row, down])
        out.append(plants)
    os.makedirs(f'{BASE}/front-plants', exist_ok=True)
    with open(f'{BASE}/front-plants/{key}.json', 'w') as f:
        json.dump(out, f, separators=(',', ':'))
    shutil.rmtree(where)
    return len(views)


mine, of = map(int, sys.argv[sys.argv.index('--shard') + 1].split('/')) if '--shard' in sys.argv else (0, 1)
while True:
    keys = [n[:-5] for n in sorted(os.listdir(f'{BASE}/front-masks')) if zlib.crc32(n.encode()) % of == mine and n.endswith('.json') and os.path.isdir(f'{BASE}/front-views/{n[:-5]}')]
    for key in keys:
        t = time.time()
        print(key, read(key), 'files of views', round(time.time() - t), 's', flush=True)
    if '--watch' not in sys.argv or (not keys and subprocess.run(['pgrep', '-f', 'read-fronts.ts'], capture_output=True).returncode):
        break
    if not keys:
        time.sleep(20)
