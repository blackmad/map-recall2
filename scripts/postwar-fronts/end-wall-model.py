"""The windows and doors on the photos of end-wall-photos.ts, by a free detector (lane post-war housing, 2026-12-25).

    python3 -m venv venv && venv/bin/pip install tensorflow-cpu pillow
    curl -s https://storage.googleapis.com/download.tensorflow.org/models/object_detection/faster_rcnn_inception_resnet_v2_atrous_oid_v4_2018_12_12.tar.gz | tar xz -C <dir>
    venv/bin/python -I scripts/postwar-fronts/end-wall-model.py <dir>/faster_rcnn_inception_resnet_v2_atrous_oid_v4_2018_12_12/frozen_inference_graph.pb [--shard 0/2] [--watch] [--photos <folder>] [--first <pand>,...]

Faster R-CNN on Inception ResNet, trained on Open Images V4 (TensorFlow detection model zoo, Apache 2.0). Writes
artifacts/postwar-fronts/end-boxes-<shard>.jsonl, one line a photo: [class, sureness, left, top, right, bottom] in pixels
for every window (w) and door (d). On the 86 walls read by eye it missed none of the walls with windows, and saw a
window on one of the 14 blank ones. One photo at a time: four on one sheet is four times as fast and loses half the windows.
--watch goes on until the photo run stops adding pictures for five minutes. Goes on where it stopped.
"""
import glob, json, os, sys, time

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import numpy as np
import tensorflow as tf
from PIL import Image
from tensorflow.core.protobuf import rewriter_config_pb2

BASE = 'artifacts/postwar-fronts'
# --photos <folder>: another set of straight photos, all of them read; its boxes go to <folder>-boxes-<shard>.jsonl.
SET = sys.argv[sys.argv.index('--photos') + 1] if '--photos' in sys.argv else None
PHOTOS, BOXES = (SET, f'{SET}-boxes') if SET else (f'{BASE}/end-photos', f'{BASE}/end-boxes')
CLASSES = {485: 'w', 160: 'd'}  # oid_v4_label_map: Window, Door
mine, of = map(int, sys.argv[sys.argv.index('--shard') + 1].split('/')) if '--shard' in sys.argv else (0, 1)
OUT = f'{BOXES}-{mine}.jsonl'

FIRST = sys.argv[sys.argv.index('--first') + 1].split(',') if '--first' in sys.argv else []

graph = tf.Graph()
with graph.as_default():
    definition = tf.compat.v1.GraphDef()
    with open(sys.argv[1], 'rb') as f:
        definition.ParseFromString(f.read())
    tf.import_graph_def(definition, name='')
config = tf.compat.v1.ConfigProto(intra_op_parallelism_threads=max(1, 4 // of), inter_op_parallelism_threads=1)
# Half precision: twice as fast on processors that have it, and 70 of 71 boxes the same.
config.graph_options.rewrite_options.auto_mixed_precision_onednn_bfloat16 = rewriter_config_pb2.RewriterConfig.ON
session = tf.compat.v1.Session(graph=graph, config=config)

done = set()
for other in glob.glob(f'{BOXES}-*.jsonl'):
    with open(other) as f:
        done |= {json.loads(line)['id'] for line in f if line.strip()}
last = time.time()
while True:
    # Photos with greenery over more than 0.3 of them are not used (endReads.ts), so not read either.
    names = sorted(n[:-4] for n in os.listdir(PHOTOS) if n.endswith('.jpg'))
    clear = set(names)
    if not SET:
        with open(f'{BASE}/end-photos.jsonl') as f:
            clear = {p['id'] for p in map(json.loads, f) if not p.get('none') and p['foliage'] <= 0.3}
    todo = [n for n in (sorted(names, key=lambda n: n not in FIRST)) if int(n[:16]) % of == mine and n in clear and n not in done]
    for name in todo:
        try:
            picture = Image.open(f'{PHOTOS}/{name}.jpg').convert('RGB')
        except OSError:
            continue  # still being written: next round
        w, h = picture.size
        boxes, classes, scores = (v[0] for v in session.run(['detection_boxes:0', 'detection_classes:0', 'detection_scores:0'], {'image_tensor:0': np.asarray(picture)[None]}))
        found = [[CLASSES[int(c)], round(float(s), 2), round(float(b[1]) * w), round(float(b[0]) * h), round(float(b[3]) * w), round(float(b[2]) * h)] for b, c, s in zip(boxes, classes, scores) if s > 0.1 and int(c) in CLASSES]
        with open(OUT, 'a') as f:
            f.write(json.dumps({'id': name, 'boxes': found}, separators=(',', ':')) + '\n')
        done.add(name)
        last = time.time()
    if '--watch' not in sys.argv or time.time() - last > 300:
        break
    if not todo:
        time.sleep(10)
print(f'{len(done)} photos read')
