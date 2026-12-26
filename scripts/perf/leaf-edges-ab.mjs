// What the soft leaf edges cost (src/canalRecall/look/leafEdges.ts): one standing view, redrawn as hard / soft / soft / hard in blocks,
// over and over in one page, so that whatever else the machine does falls on both.
//
//   node --import tsx scripts/perf/leaf-edges-ab.mjs [out.json] [--at lat,lng,heading]... [--n 640] [--dpr 2] [--warm 45]
//
// It serves this checkout itself (ORIGIN=<url>: another server). frameMs is a whole frame until its picture is read back. On David's Mac:
// pause our other jobs first; about 1.5 minutes a place. A software renderer (the cloud) only shows that it works.
import { existsSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serveSite } from '../frame/site.ts';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const out = argv[0]?.startsWith('--') ? null : argv[0], n = Number(opt('n', '640')), given = argv.flatMap((a, i) => a === '--at' ? [argv[i + 1]] : []);
// The OLVG's trees, the trees at Frederik Hendrikstraat, and a canal street with elms.
const places = given.length ? given : ['52.369681,4.837294,16.5', '52.377714,4.874791,21.7', '52.36028,4.88865,308'];
const site = process.env.ORIGIN ? null : await serveSite(process.cwd()), origin = process.env.ORIGIN ?? site.url;
const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', mac = existsSync(MAC), exe = mac ? MAC : process.env.PW_CHROME;
const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: mac ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = [];
for (const at of places) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: Number(opt('dpr', '2')) });
  await page.route(/sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
  await page.goto(`${origin}/canal-drive/?at=${at}&cam=fps&tier=high&governor=0&detailNotch=0&leafEdges=1`);
  await page.waitForFunction(() => { const g = window.canalRecallGame; return g?.player && g.vectorMap?._sharedFrame?.contactAo && g.state >= 3; }, null, { timeout: 600_000, polling: 1000 });
  await page.waitForTimeout(Number(opt('warm', '45')) * 1000);
  results.push({ at, ...await page.evaluate(async count => {
    const vm = window.canalRecallGame.vectorMap, host = vm.host, gl = host.renderer.getContext(), leaves = new Set(), seen = new Set();
    const walk = o => { if (!o || seen.has(o)) return; seen.add(o); for (const m of [].concat(o.material ?? [])) if (m.map && m.alphaTest > 0 && m.alphaToCoverage) leaves.add(m); o.children?.forEach(walk); };
    const own = host.renderer.render.bind(host.renderer); host.renderer.render = (scene, camera) => { walk(scene); own(scene, camera); }; host.redraw(); host.renderer.render = own;
    const kinds = [...leaves].map(m => {
      const soft = [m.onBeforeCompile, m.customProgramCacheKey];
      const hard = [function (s, r) { soft[0].call(this, s, r); s.fragmentShader = s.fragmentShader.replace(/diffuseColor\.a = clamp\([^;]*fwidth[^;]*;\s*if \(diffuseColor\.a == 0\.0\) discard;/, 'if (diffuseColor.a < alphaTest) discard;'); }, function () { return `${soft[1].call(this)}|hard`; }];
      return { m, soft, hard };
    });
    const px = new Uint8Array(4), read = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), frame = { hard: [], soft: [] }, SKIP = 4, BLOCK = 16;
    const use = mode => { window.__canalRecallLeafEdges = mode === 'soft'; for (const k of kinds) { [k.m.onBeforeCompile, k.m.customProgramCacheKey] = k[mode]; k.m.alphaToCoverage = mode === 'soft'; k.m.needsUpdate = true; } };
    for (const mode of ['hard', 'soft']) { use(mode); for (let i = 0; i < 6; i++) { host.redraw(); read(); await new Promise(r => setTimeout(r, 50)); } }
    for (let b = 0; b * BLOCK < count; b++) {
      const mode = ['hard', 'soft', 'soft', 'hard'][b % 4]; use(mode);
      for (let i = 0; i < BLOCK + SKIP; i++) { read(); const t = performance.now(); host.redraw(); read(); if (i >= SKIP) frame[mode].push(performance.now() - t); await new Promise(r => setTimeout(r, 8)); }
    }
    const at = (a, f) => +[...a].sort((x, y) => x - y)[Math.floor(a.length * f)].toFixed(3), info = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], leafMaterials: kinds.length, samples: gl.getParameter(gl.SAMPLES), n: frame.soft.length,
      frameMs: { hard: at(frame.hard, 0.5), soft: at(frame.soft, 0.5), costMedian: +(at(frame.soft, 0.5) - at(frame.hard, 0.5)).toFixed(3), p25: [at(frame.hard, 0.25), at(frame.soft, 0.25)], p90: [at(frame.hard, 0.9), at(frame.soft, 0.9)] } };
  }, n) });
  console.log(JSON.stringify(results.at(-1), null, 1));
  await page.close();
}
if (out) writeFileSync(out, `${JSON.stringify(results, null, 1)}\n`);
await browser.close();
site?.close();
