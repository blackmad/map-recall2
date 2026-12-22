"""Shop photo reader over every shop building, in resumable batches: cut, read text, keep known names and sign heights.
  nice -n 15 python scripts/shop-photos/run_city.py --work=<dir> --shops=<shops.json> --ocr=<macos-vision-ocr>
Waits while the internal disk has under 8 GB free, a repository gate is running or <work>/PAUSE exists. Stops when swap has
grown by more than --swap-gb since the start. Stop it any time; finished batches (named by their first shop) stay."""
import argparse, glob, json, os, re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps
ap = argparse.ArgumentParser(); [ap.add_argument('--' + k, required=True) for k in ('work', 'shops', 'ocr')]; ap.add_argument('--size', type=int, default=100); ap.add_argument('--start', type=int, default=0); ap.add_argument('--batches', type=int, default=10**6); ap.add_argument('--swap-gb', type=float, default=4); a = ap.parse_args()
here = os.path.dirname(os.path.abspath(__file__)); shops = json.load(open(a.shops)); os.makedirs(a.work, exist_ok=True)
swap = lambda: float(re.search(r'used = ([\d.]+)M', subprocess.run(['sysctl', 'vm.swapusage'], capture_output=True, text=True).stdout)[1]) / 1024
swap0 = swap(); print(time.strftime('%H:%M'), f'start, swap {swap0:.1f} GB', flush=True)
def guard():
    if swap() > swap0 + a.swap_gb: print(time.strftime('%H:%M'), f'stopped: swap {swap():.1f} GB, {swap0:.1f} at the start', flush=True); os._exit(3)
def hold():
    last = None
    while True:
        guard()
        why = 'asked to pause' if os.path.exists(a.work + '/PAUSE') else 'disk' if shutil.disk_usage('/System/Volumes/Data').free < 8e9 else 'gate' if subprocess.run(['pgrep', '-f', 'scripts/check-canal'], capture_output=True).stdout else None
        if not why: return
        if why != last: print(time.strftime('%H:%M'), 'waiting:', why, flush=True); last = why
        time.sleep(20)
def text(job):
    src, dst = job; guard()
    r = subprocess.run([a.ocr, '--img', src, '--rec-langs', 'nl-NL,en-US'], capture_output=True, text=True, timeout=120)
    open(dst, 'w').write(r.stdout)
    return bool(r.stdout)
for b in range(a.start, min(len(shops), a.start + a.batches * a.size), a.size):
    d = f'{a.work}/from{b:05d}'
    if os.path.exists(d + '/signs.json'): continue
    hold(); t = time.time(); shutil.rmtree(d, ignore_errors=True); [os.makedirs(f'{d}/{k}') for k in ('cuts', 'prep', 'ocr/raw', 'ocr/prep')]
    json.dump(shops[b:b + a.size], open(d + '/shops.json', 'w'))
    ps = [subprocess.Popen(['node', '--import', 'tsx', here + '/cut.ts', f'--shops={d}/shops.json', f'--out={d}/cuts', f'--shard={k}/2', '--per=4'], stdout=subprocess.DEVNULL) for k in (0, 1)]
    while any(p.poll() is None for p in ps):
        time.sleep(5)
        if swap() > swap0 + a.swap_gb: [p.kill() for p in ps]; guard()
    if any(p.returncode for p in ps): sys.exit(f'cutting failed in {d}')
    idx = [s for f in sorted(glob.glob(d + '/cuts/index-*.json')) for s in json.load(open(f))]; json.dump(idx, open(d + '/all.json', 'w'))
    # One photo is never an answer: only buildings with two are read.
    use = [s for s in idx if len(s.get('cuts', [])) >= 2]; json.dump(use, open(d + '/index.json', 'w')); cuts = [c['file'] for s in use for c in s['cuts']]
    for c in cuts:
        im = ImageOps.autocontrast(Image.open(f'{d}/cuts/{c}').convert('RGB'), cutoff=1, preserve_tone=True); im.resize((im.width * 2, im.height * 2), Image.LANCZOS).save(f'{d}/prep/{c}', compress_level=1)
    hold()
    with ThreadPoolExecutor(2) as e: ok = sum(e.map(text, [(f'{d}/{k}/{c}', f'{d}/ocr/{o}/{c}.json') for c in cuts for k, o in (('cuts', 'raw'), ('prep', 'prep'))]))
    subprocess.run([sys.executable, here + '/read_signs.py', f'--work={d}', f'--out={d}/signs.tmp'], check=True, stdout=subprocess.DEVNULL); os.rename(d + '/signs.tmp', d + '/signs.json')
    shutil.rmtree(d + '/prep'); print(time.strftime('%H:%M'), os.path.basename(d), len(use), 'of', len(idx), 'have two photos,', 2 * len(cuts) - ok, 'text failures,', round(time.time() - t), 's', flush=True)
print('done')
