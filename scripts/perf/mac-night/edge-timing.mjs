// node edge-timing.mjs <repo> <base url> [seconds to settle]: cost of the softer edges, one page at a time, capped at 30 fps (FLAT=1: flat out).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const [repo, base, settle = '60'] = process.argv.slice(2);
const { chromium } = createRequire(repo + '/package.json')('playwright');
const mac = process.platform === 'darwin', exe = [process.env.PW_CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && fs.existsSync(p));
const N = +(process.env.N || 60), DSF = +(process.env.DSF || 2);
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: mac ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = [];
for (const [name, at] of [['eggertstraat', '52.37392,4.89250,335'], ['weteringschans', '52.36028,4.88865,308']]) for (const edges of [1, 0]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: DSF });
  await page.route(u => u.origin !== new URL(base).origin && /^https?:$/.test(u.protocol), r => r.abort());
  await page.goto(`${base}/canal-drive/?at=${at}&cam=fps&tier=high&governor=0&detailNotch=0&edges=${edges}`);
  await page.waitForFunction(() => { const g = window.canalRecallGame; return g?.player && g.vectorMap?._sharedFrame && g.state >= 3; }, null, { timeout: 180000 });
  await page.waitForTimeout(+settle * 1000);
  const r = await page.evaluate(`(async () => {
    const N = ${N}, vm = canalRecallGame.vectorMap, sf = vm._sharedFrame, ao = sf.contactAo, L = sf.lively, own = ao.draw.bind(ao);
    canalRecallGame.player.handleInput = () => {}; canalRecallGame.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
    let gl = null, mode = 0; const ext = () => gl.getExtension('EXT_disjoint_timer_query_webgl2'), queries = [], px = new Uint8Array(4);
    const pass = [[], [], []], frame = [[], [], []]; let drawn = -1;
    ao.draw = (g, a, b, o) => {
      gl = g; drawn = mode; if (mode === 0) return false;
      const x = ext(), q = x && g.createQuery(); if (q) g.beginQuery(x.TIME_ELAPSED_EXT, q);
      const ok = own(g, a, b, mode === 1 ? { ...o, near: 0, proud: 0 } : o);
      if (q) { g.endQuery(x.TIME_ELAPSED_EXT); queries.push([mode, q]); } return ok;
    };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < N * 3; i++) {
      mode = [0, 1, 2, 2, 1, 0][i % 6]; drawn = -1;
      if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t = performance.now(); vm.host.triggerRepaint(); await new Promise(r => requestAnimationFrame(r));
      for (let k = 0; k < 20 && drawn < 0; k++) await wait(2);
      if (gl) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (drawn === mode && i > 5) frame[mode].push(performance.now() - t); }
      await wait(Math.max(0, ${process.env.FLAT ? 0 : 33} - (performance.now() - t)));
    }
    await wait(500);
    const x = ext(), disjoint = x && gl.getParameter(x.GPU_DISJOINT_EXT);
    for (const [m, q] of queries) if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) pass[m].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
    const s = a => { a.sort((p, q) => p - q); return a.length ? { n: a.length, p25: +a[a.length >> 2].toFixed(2), p50: +a[a.length >> 1].toFixed(2), p75: +a[Math.floor(a.length * 0.75)].toFixed(2) } : null; };
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return { gpu: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], timer: !!x, disjoint, lost: gl.isContextLost(),
      passGpuMs: { shade: s(pass[1]), shadeAndEdges: s(pass[2]) }, frameMs: { none: s(frame[0]), shade: s(frame[1]), shadeAndEdges: s(frame[2]) } };
  })()`);
  out.push({ name, edgesFlag: edges, ...r }); console.log(JSON.stringify(out.at(-1)));
  await page.screenshot({ path: `${process.env.OUT || '.'}/timing-${name}-${edges}.jpg`, type: 'jpeg', quality: 70 });
  await page.close();
}
await browser.close();
