"""Shop photo reader, step 3 (test): which of a few sign faces is the main sign lettered in? FontDNA-V2 answers, and
only when two photos from different spots give the same kind of lettering. The shape overlay is kept as a comparison: on the
first 68 shops it was often wrong where FontDNA was right.
  shape   the words the text reader found are drawn in every face, spaced to the photo's width, and laid over the photo
  dna     FontDNA-V2 embeds the photo's lettering and the same words drawn in every face; nearest wins

  python match_font.py --work=<dir> --signs=<signs.json> --dna=<glyphdna.onnx> --out=<fonts.json>

Faces marked `stand-in` are fonts of this Mac, used for the test only: the game would need a free look-alike.
"""
import argparse, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from read_signs import agree, contains, family, fold, lines_of, kmeans, white_point

S = '/System/Library/Fonts/Supplemental/'
FACES = {  # name: (file, index, style, stand-in for)
    'Archivo Black': ('public/canal-drive/fonts/ArchivoBlack-Regular.ttf', 0, 'sans', None),
    'Arial Bold': (S + 'Arial Bold.ttf', 0, 'sans', 'Arimo Bold'),
    'Arial': (S + 'Arial.ttf', 0, 'sans', 'Arimo'),
    'Futura': (S + 'Futura.ttc', 0, 'sans', 'Jost'),
    'Gill Sans Bold': (S + 'GillSans.ttc', 1, 'sans', 'Lato Bold'),
    'Bebas Neue': ('data/retail-ground/fonts/bebasneue-BebasNeue-Regular.ttf', 0, 'condensed', None),
    'Anton': ('public/canal-drive/fonts/Anton-Regular.ttf', 0, 'condensed', None),
    'Abril Fatface': ('data/retail-ground/fonts/abrilfatface-AbrilFatface-Regular.ttf', 0, 'serif', None),
    'Georgia Bold': (S + 'Georgia Bold.ttf', 0, 'serif', 'Gelasio Bold'),
    'Didot': (S + 'Didot.ttc', 0, 'serif', 'Playfair Display'),
    'Rockwell Bold': (S + 'Rockwell.ttc', 2, 'slab', 'Rokkitt Bold'),
    'Lobster': ('data/retail-ground/fonts/lobster-Lobster-Regular.ttf', 0, 'script', None),
    'Pacifico': ('public/canal-drive/fonts/Pacifico-Regular.ttf', 0, 'script', None),
    'Snell Roundhand': (S + 'SnellRoundhand.ttc', 0, 'script', 'Great Vibes'),
}
KIND = {'sans': 'plain', 'condensed': 'plain', 'serif': 'serif', 'slab': 'serif', 'script': 'script'}
H = 64
_font = {}
def font(n):
    if n not in _font: _font[n] = ImageFont.truetype(FACES[n][0], 90, index=FACES[n][1])
    return _font[n]
def tight(a):
    ys, xs = np.where(a > .35)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1] if len(ys) else a
def draw(n, text, track):
    f = font(n); x = 60.; im = Image.new('L', (int(f.getlength(text) + max(0, track) * len(text) + 200), 260)); d = ImageDraw.Draw(im)
    if track == 0: d.text((x, 60), text, 255, font=f)
    else:
        for i, ch in enumerate(text): d.text((x + f.getlength(text[:i + 1]) - f.getlength(ch) + track * i, 60), ch, 255, font=f)
    return tight(np.asarray(im) / 255.)
def fit(n, text, aspect):
    """The words in face n, letter-spaced (within what a sign painter would) toward the photo's proportions."""
    best = None
    for t in ((0,) if FACES[n][2] == 'script' else (-6, -3, 0, 5, 10, 18, 28, 40)):
        a = draw(n, text, t); r = a.shape[1] / a.shape[0]; e = abs(np.log(r / aspect))
        if best is None or e < best[0] - .01: best = (e, a)
    return best
def size(a, w, h): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((w, h), Image.LANCZOS)) / 255.
def ncc(a, b):
    a, b = a - a.mean(), b - b.mean(); return float((a * b).sum() / (np.sqrt((a * a).sum() * (b * b).sum()) + 1e-6))
def shape_score(ink, text, n):
    e, a = fit(n, text, ink.shape[1] / ink.shape[0]); w = ink.shape[1]
    b = np.pad(size(a, w, H), 4); p = np.pad(ink, 4)
    s = max(ncc(p, np.roll(np.roll(b, dx, 1), dy, 0)) for dx in (-3, 0, 3) for dy in (-3, 0, 3))
    return s - .5 * max(0, e - .04)

def crop(work, l):
    im = Image.open(f"{work}/cuts/{l['cut']['file']}").convert('RGB'); x0, y0, x1, y1 = l['px']; W, Hh = im.size; h = (y1 - y0) * Hh
    return im.crop([int(x0 * W - .12 * h), int(y0 * Hh - .12 * h), int(x1 * W + .12 * h), int(y1 * Hh + .12 * h)])
def ink_of(im, box=None):
    """Lettering 0..1 from its two colours; the colour along the rim is the board."""
    a = np.asarray(im).astype(float); c, sh = kmeans(a.reshape(-1, 3), 2)
    rim = np.concatenate([a[:2].reshape(-1, 3), a[-2:].reshape(-1, 3)]); g = int(((c - np.median(rim, 0)) ** 2).sum(1).argmin())
    ax = c[1 - g] - c[g]; d = float(ax @ ax)
    if d < 28 ** 2: return None
    t = np.clip((a - c[g]) @ ax / d, 0, 1)
    if box is not None:  # the middle of the strokes and the clean board, not the blurred edge between them
        q = t.ravel(); px = a.reshape(-1, 3); box['ink'] = np.median(px[q >= .9], 0) if (q >= .9).any() else c[1 - g]; box['board'] = np.median(px[q <= .1], 0) if (q <= .1).any() else c[g]
    t = tight(t)
    return size(t, max(8, int(H * t.shape[1] / t.shape[0])), H)

NEUTRAL = ('black', 'grey', 'white')
def colour_names(ink, board, white):
    """Families of the two colours under the photo's own white. A neutral letter is named by its contrast with the board:
    white lettering in shade measures grey, and grey lettering is rare."""
    g = 235 / white; i, b = family(ink * g), family(board * g)
    if i in NEUTRAL: i = 'white' if ink.sum() > board.sum() else 'black'
    return i, b

class Dna:
    def __init__(s, path):
        import onnxruntime as ort
        o = ort.SessionOptions(); o.intra_op_num_threads = 3; s.m = ort.InferenceSession(path, o, providers=['CPUExecutionProvider']); s.names = [x.name for x in s.m.get_outputs()]
    def __call__(s, a):  # a: ink 0..1; the model reads dark letters on light
        a = np.pad(a, ((6, 6), (8, 8))); w = min(320, max(16, int(round(40 * a.shape[1] / a.shape[0] / 8)) * 8)); full = int(round(40 * a.shape[1] / a.shape[0]))
        x = size(a, max(w, full), 40)[:, :w]; x = 1 - x; x = (x - x.mean()) / (x.std() + 1e-4)
        o = dict(zip(s.names, s.m.run(None, {'img': x[None, None].astype('float32'), 'cols': np.array([w // 8], 'int64')})))
        e = o[s.names[0]][0]; return e / np.linalg.norm(e)

def main():
    ap = argparse.ArgumentParser(); [ap.add_argument('--' + k, required=True) for k in ('work', 'signs', 'dna', 'out')]; ap.add_argument('--shard', default='0/1'); a = ap.parse_args(); i0, n0 = map(int, a.shard.split('/'))
    idx = {(s['pand'], s['address']): s for s in json.load(open(a.work + '/index.json')) if s.get('cuts')}; dna = Dna(a.dna); out = []
    for r in json.load(open(a.signs))[i0::n0]:
        m = r['main']
        if not m: continue
        s = idx[(r['pand'], r['address'])]; views = []
        for c in s['cuts']:
            # One line of the sign per photo, unmerged: a sign often sets its name and its trade in two faces.
            ls = [l for l in lines_of(a.work, c, s['wall'], s['marginM'], s['topM']) if len(fold(l['text'])) >= 3 and contains(l['text'], m['text']) >= .85 and abs((l['z0'] + l['z1']) / 2 - m['z']) < .5 and abs((l['x0'] + l['x1']) / 2 - m['x']) < m['widthM'] / 2 + .5]
            if ls: views.append(max(ls, key=lambda l: (l['z1'] - l['z0']) * len(l['text'])))
        if not views: continue
        ref = max(views, key=lambda l: sum(fold(l['text']) == fold(v['text']) for v in views)); views = [v for v in views if fold(v['text']) == fold(ref['text'])]
        per = []
        for l in views:
            im = crop(a.work, l); bx = {}; ink = ink_of(im, bx)
            if ink is None or (l['px'][3] - l['px'][1]) * Image.open(f"{a.work}/cuts/{l['cut']['file']}").height < 14: continue
            t = l['text'].strip(); e = dna(ink); w = ink.shape[1]
            sh = {n: round(shape_score(ink, t, n), 3) for n in FACES}
            dn = {n: round(float(e @ dna(size(fit(n, t, w / H)[1], w, H))), 3) for n in FACES}
            lc, bc = colour_names(bx['ink'], bx['board'], white_point(Image.open(f"{a.work}/cuts/{l['cut']['file']}").convert('RGB')))
            per.append(dict(file=l['cut']['file'], px=l['px'], text=t, shape=sh, dna=dn, letters=lc, board=bc))
        if per:
            top = [max(p['dna'], key=p['dna'].get) for p in per]; kind = agree([KIND[FACES[n][2]] for n in top])
            mean = {n: sum(p['dna'][n] for p in per) / len(per) for n in FACES if KIND[FACES[n][2]] == kind}
            out.append(dict(pand=r['pand'], address=r['address'], sign=m['text'], text=per[0]['text'], kind=kind, face=max(mean, key=mean.get) if mean else None, letters=agree([p['letters'] for p in per]), board=agree([p['board'] for p in per]), per=per))
    json.dump(out, open(a.out, 'w'), indent=1, ensure_ascii=False)
main()
