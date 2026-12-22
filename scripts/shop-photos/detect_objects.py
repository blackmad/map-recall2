"""Shop photo reader, step 3b: Grounding DINO boxes on every cut, on the processor. Awnings get a pass of their own: asked
in one breath with ten other things the model never names them.
  HF_HOME=<models> python detect_objects.py --work=<dir> [--shard=0/2] [--per=4]"""
import argparse, json, os, time
import torch
from PIL import Image, ImageOps
from transformers import AutoModelForZeroShotObjectDetection, AutoProcessor

M = 'IDEA-Research/grounding-dino-base'
PASSES = {'objects': 'awning. bench. table. chair. plant. bicycle. bicycle rack. hanging sign. car. van. truck. umbrella.', 'awnings': 'shop awning. canopy.'}
ap = argparse.ArgumentParser(); ap.add_argument('--work', required=True); ap.add_argument('--shard', default='0/1'); ap.add_argument('--per', type=int, default=4); a = ap.parse_args()
torch.set_num_threads(4); i0, n = map(int, a.shard.split('/')); pr = AutoProcessor.from_pretrained(M); mo = AutoModelForZeroShotObjectDetection.from_pretrained(M).eval()
cuts = [c for s in json.load(open(a.work + '/index.json')) for c in s.get('cuts', [])[:a.per]][i0::n]; t = time.time(); k = 0
for d in PASSES: os.makedirs(f'{a.work}/{d}', exist_ok=True)
for c in cuts:
    im = None
    for d, text in PASSES.items():
        f = f"{a.work}/{d}/{c['file']}.json"
        if os.path.exists(f): continue
        im = im or ImageOps.autocontrast(Image.open(f"{a.work}/cuts/{c['file']}").convert('RGB'), cutoff=1, preserve_tone=True)
        i = pr(images=im, text=text, return_tensors='pt')
        with torch.no_grad(): o = mo(**i)
        r = pr.post_process_grounded_object_detection(o, i['input_ids'], threshold=.2, text_threshold=.2, target_sizes=[im.size[::-1]])[0]
        json.dump([{'label': l, 'score': round(float(s), 3), 'box': [round(float(v), 1) for v in b]} for l, s, b in zip(r.get('text_labels', r['labels']), r['scores'], r['boxes'])], open(f, 'w')); k += 1
print(k, 'passes', round(time.time() - t), 's', flush=True)
