"""Feature maps of the flat front photos of photos.ts, for search.py (scripts/twins/README.md).

    python3 -m venv venv && venv/bin/pip install tensorflow-cpu pillow scipy
    venv/bin/python scripts/twins/features.py <photo dir> <feature dir> [--shard=0/2]

EfficientNetV2-S (Keras applications, Apache 2.0, trained on ImageNet), its two layers at a sixteenth of the picture: one
cell is 0.4 m of wall. Seven photos a second on four processors. Goes on where it stopped.
"""
import glob, os, sys

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import numpy as np
import tensorflow as tf
from PIL import Image

src, out = sys.argv[1:3]
mine, of = map(int, next((a[8:] for a in sys.argv if a.startswith('--shard=')), '0/1').split('/'))
os.makedirs(out, exist_ok=True)
base = tf.keras.applications.EfficientNetV2S(include_top=False, weights='imagenet', include_preprocessing=True, input_shape=(None, None, 3))
model = tf.keras.Model(base.input, tf.keras.layers.Concatenate()([base.get_layer('block4f_add').output, base.get_layer('block5e_add').output]))
run = tf.function(lambda x: model(x, training=False), reduce_retracing=True)
# A few picture sizes only: every new one costs a second of set-up.
HEIGHTS, WIDTHS = [640, 768, 896, 1088, 1344], [192, 256, 352, 512, 768, 1408]
up = lambda v, sizes: next((s for s in sizes if s >= v), sizes[-1])
n = 0
for photo in sorted(glob.glob(f'{src}/*.jpg')):
    name = os.path.basename(photo)[:-4]
    to = f'{out}/{name}.npy'
    if int(name) % of != mine or os.path.exists(to):
        continue
    try:
        a = np.asarray(Image.open(photo).convert('RGB'))
    except OSError:
        continue  # still being written: the next run takes it
    h, w = a.shape[0] // 32 * 32, a.shape[1] // 32 * 32
    if h < 160 or w < 96 or w > WIDTHS[-1]:
        continue
    # From the pavement up, and centred across.
    x = (a.shape[1] - w) // 2
    a = a[a.shape[0] - h:, x:x + w][-HEIGHTS[-1]:]
    h = a.shape[0]
    H, W = up(h, HEIGHTS), up(w, WIDTHS)
    z = np.full((1, H, W, 3), 128, np.float32)
    z[0, H - h:, :w] = a
    np.save(to, run(z).numpy()[0, (H - h) // 16:, :w // 16].astype(np.float16))
    n += 1
    if n % 200 == 0:
        print(n, flush=True)
print('done', n)
