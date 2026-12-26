"""
Draws bed-leaves.png, the photographed leaves, grass and flowers of the city's beds and of plants on walls (bed-leaves.ts
says where each lies, build-fronts.ts reads it).

    python3 scripts/free-plants/bed-leaves.py --textures <folder>

Needs numpy, scipy and Pillow. The folder holds the 1k pictures of CC0 models of Poly Haven, listed by
https://api.polyhaven.com/files/<model> and each saved as <model>__<picture>.img: Diffuse and Alpha of shrub_01, shrub_03,
shrub_04, searsia_lucida and grass_medium_02, and Diffuse and opacity of periwinkle_plant. Single leaves, blades and flowers
are cut out and laid together again as shoots and tufts. They are made nearly grey, so a plant's own colour tints them.
"""
import argparse, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument('--textures', required=True); ap.add_argument('--out', default=os.path.join(HERE, 'bed-leaves.png')); args = ap.parse_args()
N = 2048  # drawn at four times its size
R = random.Random(11)


def sheet_of(model, alpha='Alpha'):
    i = Image.open(os.path.join(args.textures, f'{model}__Diffuse.img')).convert('RGB').resize((1024, 1024))
    a = Image.open(os.path.join(args.textures, f'{model}__{alpha}.img')).convert('L').resize((1024, 1024))
    i.putalpha(a.point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.GaussianBlur(0.7)))
    return i


def cut(sheet, box, turn=0, opening=6):
    """The biggest piece in a box (of a 400 wide picture), without the loose scraps round it, turned so that its tip is up."""
    a = np.array(sheet.crop(tuple(int(v * 2.56) for v in box))); solid = a[..., 3] > 100
    if opening: solid = nd.binary_opening(solid, iterations=opening)
    lab, n = nd.label(solid); big = lab == 1 + int(np.argmax(nd.sum(solid, lab, range(1, n + 1))))
    a[..., 3] = np.where(nd.binary_dilation(big, iterations=1), a[..., 3], 0)
    i = Image.fromarray(a).rotate(turn, expand=True, resample=3); return i.crop(i.getbbox())


def pale(i, mean=150, keep=0.3, contrast=1.0):
    """Nearly grey, `mean` light on average; `keep`: how much of its own colour stays, round its own middle colour."""
    a = np.array(i).astype(float); m = a[..., 3] > 200; mid = np.array([a[..., k][m].mean() for k in range(3)]); L = a[..., :3].mean(-1); lm = L[m].mean()
    for k in range(3):
        own = a[..., k] / mid[k] * lm; a[..., k] = np.clip((lm + (L + (own - L) * keep - lm) * contrast) * mean / lm, 0, 255)
    return Image.fromarray(a.astype('uint8'))


def tone(i, v, hue=(1, 1, 1)):
    a = np.array(i).astype(float)
    for k in range(3): a[..., k] = np.clip(a[..., k] * v * hue[k], 0, 255)
    return Image.fromarray(a.astype('uint8'))


def put(c, i, x, y, size, turn, narrow=1.0, foot=False):
    """A leaf `size` long, its middle (or its foot) at x, y."""
    s = size / i.height; j = i.resize((max(2, int(i.width * s * narrow)), max(2, int(size))), 3).rotate(turn, expand=True, resample=3)
    if foot: q = math.radians(turn); x -= math.sin(q) * size / 2; y -= math.cos(q) * size / 2
    left, top = int(x - j.width / 2), int(y - j.height / 2)
    if left < 0 or top < 0: j = j.crop((max(0, -left), max(0, -top), j.width, j.height)); left, top = max(0, left), max(0, top)
    if j.width and j.height and left < c.width and top < c.height: c.alpha_composite(j, (left, top))


s1, s3, s4, se, gr, pw = sheet_of('shrub_01'), sheet_of('shrub_03'), sheet_of('shrub_04'), sheet_of('searsia_lucida'), sheet_of('grass_medium_02'), sheet_of('periwinkle_plant', 'opacity')
FINE = [pale(cut(s4, b, t), 150, 0.35, 1.15) for b, t in (((108, 250, 146, 368), 0), ((236, 150, 282, 235), 0), ((232, 268, 262, 352), 0), ((52, 36, 92, 130), -20), ((212, 26, 246, 126), 5), ((150, 276, 194, 372), 5))]
WIDE = [pale(cut(pw, b, t), 150, 0.3, 0.85) for b, t in (((140, 315, 262, 392), 59), ((252, 312, 354, 392), 56), ((82, 40, 150, 78), 80), ((226, 262, 292, 308), 80))]
TOOTH = [pale(cut(s1, b, t), 150, 0.3, 1.2) for b, t in (((82, 160, 190, 312), 0), ((282, 152, 372, 290), -10), ((176, 4, 276, 146), 0))] + [pale(cut(s3, b, t), 150, 0.3, 1.2) for b, t in (((12, 122, 126, 248), 0), ((184, 150, 238, 232), 0), ((126, 46, 206, 142), 0))]
BLADE = [pale(cut(gr, b, t, 0), 165, 0.5, 1.0) for b, t in (((12, 4, 60, 392), 0), ((44, 60, 112, 390), 0), ((250, 66, 326, 362), 0), ((362, 10, 392, 398), 0), ((132, 88, 156, 292), 0), ((324, 100, 350, 240), 0))]
FLOWER = [pale(cut(pw, b), 215, 0.0, 0.8) for b in ((113, 94, 213, 197), (315, 236, 388, 311))]

RECT = dict(small=(0, 0, .4, .4), broad=(.4, 0, .4, .4), lobed=(0, .4, .4, .4), blades=(.4, .4, .4, .4), spike=(.82, 0, .16, .8), blossom=(0, .8, .2, .2), single=(.2, .8, .2, .2))
C = {k: Image.new('RGBA', (int(w * N), int(h * N))) for k, (_, _, w, h) in RECT.items()}


def shoot(c, x, y, turn, length, leaves, size, pairs, light, narrow=1.0):
    """A stem with a pair of leaves at each step, smaller and lighter to its tip; two of three pairs show from the side."""
    q = math.radians(turn); hue = (0.95 + 0.1 * R.random(), 1, 0.92 + 0.14 * R.random())
    tip = (x - math.sin(q) * length, y - math.cos(q) * length)
    ImageDraw.Draw(c).line([(x, y), tip], fill=tuple(int(120 * light * h) for h in (1.05, 0.95, 0.85)) + (255,), width=max(3, int(size * 0.07)))
    for k in range(pairs):
        t = k / max(1, pairs - 1); px, py = x + (tip[0] - x) * t, y + (tip[1] - y) * t; L = size * (1.1 - 0.5 * t)
        for s in (-1, 1): put(c, tone(R.choice(leaves), light * (0.68 + 0.42 * t) * (0.85 + 0.3 * R.random()), hue), px, py, L * (0.85 + 0.3 * R.random()), turn + s * (68 - 34 * t + R.uniform(-14, 14)), narrow * R.uniform(0.6, 1.0), True)
    put(c, tone(R.choice(leaves), light * 1.12, hue), *tip, size * 0.62, turn + R.uniform(-10, 10), narrow, True)


def spray(c, leaves, rings, size, pairs, narrow=1.0, loose=0.05):
    """Shoots from the middle out, seen from above: the long dark ones first, the short light ones on top."""
    W = c.width
    for n, start, length, light in rings:
        a0 = R.uniform(0, 360); off = (R.uniform(-1, 1) * loose, R.uniform(-1, 1) * loose)
        for k in range(n):
            a = a0 + 360 * k / n + R.uniform(-14, 14); q = math.radians(a); r = W * start * R.uniform(0.7, 1.2)
            shoot(c, W * (0.5 + off[0]) - math.sin(q) * r, W * (0.5 + off[1]) - math.cos(q) * r, a, W * length * R.uniform(0.75, 1.1), leaves, W * size, pairs, light * R.uniform(0.85, 1.12), narrow)
    for k in range(5): put(c, tone(R.choice(leaves), R.uniform(.95, 1.2)), W / 2, W / 2, W * size * 0.8, 72 * k + R.uniform(-9, 9), narrow, True)


spray(C['small'], FINE, [(18, .12, .33, .5), (16, .14, .23, .7), (7, .08, .16, .85), (7, .04, .16, 1.0), (6, .02, .13, 1.12)], .1, 6, loose=.1)
spray(C['broad'], WIDE, [(13, .12, .29, .42), (11, .1, .24, .68), (7, .06, .2, .9), (6, .02, .16, 1.05)], .15, 4, .85, .07)
c = C['lobed']; W = c.width
for k in range(150):  # leaves on stalks, each turned its own way, lying over one another like tiles
    t = k / 150; a = R.uniform(0, 6.283); r = W * 0.4 * math.sqrt(R.random()) * (1 - 0.25 * t); x, y = W / 2 + math.sin(a) * r, W / 2 + math.cos(a) * r
    put(c, tone(R.choice(TOOTH), (0.34 + 0.8 * t) * R.uniform(0.8, 1.2), (R.uniform(.95, 1.06), 1, R.uniform(.9, 1.04))), x, y, W * R.uniform(.11, .17), -math.degrees(math.sin(a)) * 0.8 + R.gauss(0, 60), R.uniform(.55, 1))
# A tuft of grass from the side: dried and green blades from one foot, each bent over as far as it leans.
c = C['blades']; W = c.width
for k in range(120):
    lean = R.uniform(-1, 1); high = W * (0.97 - 0.36 * abs(lean) ** 1.5) * R.uniform(0.55, 1); foot = W / 2 + lean * W * 0.08; b = np.array(R.choice(BLADE)); light = R.uniform(.55, 1.25) * (0.65 + 0.35 * k / 120); hue = (1.12, 1.0, .72) if R.random() < .14 else (1, 1, .93)
    strip = Image.fromarray(b).resize((max(8, int(W * R.uniform(.009, .018))), int(high)), 3); px = np.array(strip).astype(float); H = px.shape[0]
    px[..., 3] = 255 * np.clip(np.linspace(0, 6, H), 0.25, 1)[:, None]; L = px[..., :3].mean(-1, keepdims=True); row = L.mean(1, keepdims=True); px[..., :3] = np.clip(row / max(1, row.mean()) * 165 * light * np.array(hue), 0, 255)
    out = np.zeros((W, W, 4), 'uint8')
    for y in range(H):
        t = 1 - y / H; x = foot + lean * W * 0.42 * t ** 2.1; drop = abs(lean) * W * 0.12 * t ** 4; yy = int(W - 1 - (H - 1 - y) + drop); w = max(2, int(px.shape[1] * (1 - 0.8 * t ** 2))); x0 = int(max(0, min(W - w, x - w / 2)))
        if 0 <= yy < W: row_px = px[y, :w]; out[yy, x0:x0 + w] = row_px; out[max(0, yy - 1), x0:x0 + w] = row_px
    c.alpha_composite(Image.fromarray(out))
# Whorls of small flowers up a stem, the lowest the fullest, a few still in bud at the tip.
c = C['spike']; W, H = c.size; ImageDraw.Draw(c).line([(W / 2, H), (W / 2, 20)], fill=(120, 128, 112, 255), width=18)
for k in range(17):
    t = k / 16; cy = H * .93 - t * H * .88; r = W * (.4 - .27 * t)
    for i in range(int(13 - 6 * t)):
        a = R.uniform(0, 6.283); d = math.sqrt(R.random()); put(c, tone(R.choice(FLOWER), R.uniform(.5, 1.12)), W / 2 + math.cos(a) * d * r, cy + math.sin(a) * H * .02, W * (.3 - .13 * t) * R.uniform(.7, 1.15), R.uniform(0, 360), R.uniform(.45, 1))
c = C['blossom']; W = c.width
for k in range(24):
    t = (k + .5) / 24; r = W * .38 * math.sqrt(1 - t); a = k * 2.39996; put(c, tone(R.choice(FLOWER), .55 + .55 * t), W / 2 + math.cos(a) * r, W / 2 + math.sin(a) * r, W * .27 * R.uniform(.85, 1.1), R.uniform(0, 72), 1 - .3 * abs(math.cos(a)) * (1 - t))
put(C['single'], tone(FLOWER[0], 1.1), W / 2, W / 2, W * .94, 0)

# How light each is on average, linear: a plant's own colour is multiplied by it.
LIGHT = dict(small=.37, broad=.36, lobed=.36, blades=.3, spike=.58)
for k, want in LIGHT.items():
    a = np.array(C[k]).astype(float); m = a[..., 3] > 100
    for _ in range(6): a[..., :3] = np.clip(a[..., :3] * (want / ((a[..., :3][m] / 255) ** 2.2).mean()) ** (1 / 2.2), 0, 255)
    C[k] = Image.fromarray(a.astype('uint8'))
out = Image.new('RGBA', (N, N))
for k, (x, y, w, h) in RECT.items(): out.paste(C[k], (int(x * N), int(y * N)))
a = np.array(out); far = a[..., 3] < 100
# Between the leaves lies their own colour, so that small copies of the picture keep no dark rim.
near = nd.distance_transform_edt(far, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(near)]
Image.fromarray(a).resize((512, 512), 3).save(args.out)
