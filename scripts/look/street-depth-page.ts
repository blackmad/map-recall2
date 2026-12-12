/**
 * Street-depth review page (lane depth-poses, 2026-12-11): panorama cut and game frames side by side at the pinned poses,
 * with the numbers (scripts/look/street-depth-run.ts metrics.json) and what the engine was doing.
 *
 *   node --import tsx scripts/look/street-depth-page.ts <out dir> <label>=<capture dir> [<label>=<capture dir> ...]
 *   node --import tsx scripts/look/street-depth-page.ts artifacts/depth/page baseline=artifacts/depth/baseline after=artifacts/depth/run-b
 *
 * Writes <out dir>/index.html (images are linked by relative path, not copied). Two or three capture folders: before and
 * after (and a third). The panorama comes from the first folder that has `<pose>/pano.png`. A click opens an image in a
 * lightbox (the frame's own pixels, scrollable); a click or Escape closes it. The mask overlay is the facade mask.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DEPTH_POSES } from '../perf/framePoses.ts';

const out = process.argv[2], specs = process.argv.slice(3).map(s => { const i = s.indexOf('='); return { label: s.slice(0, i), dir: s.slice(i + 1) }; });
if (!out || specs.length < 1 || specs.length > 5 || specs.some(s => !s.label || !s.dir)) { console.error('usage: street-depth-page.ts <out dir> <label>=<capture dir> [up to four more]   (DEPTH_PAGE_TITLE, DEPTH_PAGE_INTRO: optional heading and a line under it)'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const rel = (file: string) => path.relative(out, file).split(path.sep).join('/');
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const read = (file: string) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);
const num = (v: unknown, d = 1) => (typeof v === 'number' ? v.toFixed(d) : '-');
const pct = (v: unknown) => (typeof v === 'number' ? `${(v * 100).toFixed(2)} %` : '-');

// A pose none of the captures shot is left off the page.
const sections = DEPTH_POSES.filter(pose => specs.some(s => fs.existsSync(path.join(s.dir, pose.name, 'frame.png')))).map(pose => {
  const panoFrom = specs.find(s => fs.existsSync(path.join(s.dir, pose.name, 'pano.png')));
  const cols = [
    ...(panoFrom ? [{ label: 'panorama', img: path.join(panoFrom.dir, pose.name, 'pano.png'), caption: (() => { const j = read(path.join(panoFrom.dir, pose.name, 'pano.json')); return j ? `${j.timestamp?.slice(0, 10)}, ${j.distM} m from the pose, ${j.vfovDeg} deg lens (open data, data.amsterdam.nl)` : ''; })() }] : []),
    ...specs.filter(s => fs.existsSync(path.join(s.dir, pose.name, 'frame.png'))).map(s => {
      const e = read(path.join(s.dir, pose.name, 'engine.json'))?.asPlayed;
      return { label: s.label, img: path.join(s.dir, pose.name, 'frame.png'), caption: e ? `tier ${e.tier}, notch ${e.notch}, dpr ${e.pixelRatio}, shadows ${e.shadows?.shadowsOn ? 'on' : 'off'}, ${e.shadows?.castersVisible} casters${read(path.join(s.dir, pose.name, 'engine.json'))?.flags ? `, flags ${read(path.join(s.dir, pose.name, 'engine.json')).flags}` : ''}` : '' };
    }),
  ];
  const metric = (key: 'darkest5' | 'spread' | 'meanFacade' | 'meanFrame') => {
    const row = [`<td>${key}</td>`];
    if (panoFrom) row.push(`<td>${num(read(path.join(panoFrom.dir, pose.name, 'metrics.json'))?.pano?.[key])}</td>`);
    for (const s of specs) row.push(`<td>${num(read(path.join(s.dir, pose.name, 'metrics.json'))?.game?.[key])}</td>`);
    return `<tr>${row.join('')}</tr>`;
  };
  const head = ['<th></th>', ...(panoFrom ? ['<th>panorama</th>'] : []), ...specs.map(s => `<th>${esc(s.label)}</th>`)].join('');
  const shadowRow = `<tr><td>shadow pixels moved</td>${panoFrom ? '<td>-</td>' : ''}${specs.map(s => `<td>${pct(read(path.join(s.dir, pose.name, 'metrics.json'))?.shadowsRuntime?.movedShare)}</td>`).join('')}</tr>`;
  return `<section><h2>${esc(pose.name)} <small>${pose.rider[1]}, ${pose.rider[0]}, heading ${pose.bearing} deg</small></h2>
<div class="row">${cols.map(c => `<figure><img loading="lazy" src="${rel(c.img)}" data-full="${rel(c.img)}" alt="${esc(c.label)}"><figcaption><b>${esc(c.label)}</b> ${esc(c.caption)}</figcaption></figure>`).join('')}</div>
<table><tr>${head}</tr>${metric('darkest5')}${metric('spread')}${metric('meanFacade')}${metric('meanFrame')}${shadowRow}</table>
<p class="note">Facade pixels only (the pixels that change when the buildings are hidden). darkest5: mean luma of the darkest 5 %; spread: median 32 px tile standard deviation of luma; luma 0-255. The panorama column uses the game frame's mask: approximate.</p></section>`;
}).join('\n');

fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Street depth: pinned poses</title>
<style>
body{font:14px/1.4 system-ui,sans-serif;margin:0;background:#16181b;color:#e8e8e8}
header,section{padding:12px 18px}h1{font-size:18px;margin:0}h2{font-size:16px;margin:8px 0}small{color:#9aa}
.row{display:flex;gap:10px;flex-wrap:wrap}figure{margin:0;flex:1 1 ${specs.length >= 5 ? '32%' : specs.length >= 3 ? '24%' : '32%'};min-width:260px}
figure img{width:100%;height:auto;display:block;cursor:zoom-in;background:#000}figcaption{font-size:12px;color:#bbb;padding:3px 0}
table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #333;padding:3px 10px;text-align:right}td:first-child{text-align:left}
.note{color:#888;font-size:12px;max-width:900px}
#lb{position:fixed;inset:0;background:rgba(0,0,0,.92);display:none;overflow:auto;z-index:9;cursor:zoom-out}#lb.on{display:block}
#lb img{display:block;margin:0 auto;max-width:none}#lb.fit img{max-width:100vw;max-height:100vh;width:auto;height:auto}
</style>
<header><h1>${esc(process.env.DEPTH_PAGE_TITLE || 'Street depth: pinned first-person poses')}</h1>${process.env.DEPTH_PAGE_INTRO ? `<p>${esc(process.env.DEPTH_PAGE_INTRO)}</p>` : ''}<div class="note">Click an image to open it large; click again or press Escape to close; ${specs.map(s => esc(s.label)).join(', ')}.</div></header>
${sections}
<div id="lb" class="fit"><img alt=""></div>
<script>
const lb=document.getElementById('lb'),big=lb.querySelector('img');
document.querySelectorAll('figure img').forEach(i=>i.addEventListener('click',()=>{big.src=i.dataset.full;lb.className='on fit'}));
lb.addEventListener('click',e=>{if(lb.classList.contains('fit')&&e.target===big){lb.classList.remove('fit');return}lb.className=''});
addEventListener('keydown',e=>{if(e.key==='Escape')lb.className=''});
</script></html>`);
console.log(`wrote ${path.join(out, 'index.html')}`);
