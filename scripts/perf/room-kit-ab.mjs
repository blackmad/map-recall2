// On a computer with a graphics card only; the cloud's software renderer has no timer.
// What the furnished shop rooms cost a frame, old build against new: at one standing view, redraws in alternating
// blocks with the rooms on and off, for each origin in turn, twice round.
//   node scripts/perf/room-kit-ab.mjs <playwright dir> old=http://127.0.0.1:4711 new=http://127.0.0.1:4712 [--shots dir] [--n 400] [--warm 20]
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const { chromium } = createRequire(path.join(path.resolve(argv[0]), 'x.js'))('playwright');
const builds = argv.filter(a => /^\w+=http/.test(a)).map(a => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; });
const n = Number(opt('n', '400')), shots = opt('shots', null), rounds = Number(opt('rounds', '2')), at = opt('at', '52.373860,4.893913,325');
const limit = Number(opt('limit', '600'));
setTimeout(() => { console.error(`gave up after ${limit} s`); process.exit(3); }, limit * 1000).unref();
const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', mac = existsSync(MAC), exe = mac ? MAC : process.env.PW_CHROME;
const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: mac ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (let round = 1; round <= rounds; round++) for (const [name, origin] of round % 2 ? builds : [...builds].reverse()) {
    const page = await browser.newPage({ viewport: { width: Number(opt('w', '1512')), height: Number(opt('h', '900')) }, deviceScaleFactor: Number(opt('dpr', '2')) });
    await page.route(/sentry\.io|google-analytics|googletagmanager/, r => r.fulfill({ status: 200, body: '{}' }));
    await page.goto(`${origin}/canal-drive/?at=${at}&tier=high&governor=0&roomKit=1&cam=${opt('cam', 'fps')}`);
    await page.waitForFunction(() => { const g = window.canalRecallGame; return g?.player && g.camera?.introOverview === 0 && g.state >= 3; }, null, { timeout: 300_000, polling: 250 });
    await page.evaluate(([lat, lng, heading, cam]) => { // the rider exactly at the pose, standing (scripts/frame/ride.ts)
      const g = window.canalRecallGame, l = g.osmLoader; g.state = 4; g.player.handleInput = () => {};
      if (window.CanalRecallCar) window.CanalRecallCar = { ...window.CanalRecallCar, constrainCarToRoad: () => 'on-road', trackDeadEnd: () => false };
      const place = () => { const w = l.latLngToWorld(lat, lng); Object.assign(g.player, { x: w.x, y: w.y, angle: (heading - 90) * Math.PI / 180, speed: 0, vx: 0, vy: 0 }); };
      g.player.update = place; place(); g.camera.viewMode = 'chase'; g.vectorMap.setCamView?.(cam); g.camera.resetForRide?.(g.player);
    }, [...at.split(',').map(Number), opt('cam', 'fps')]);
    console.error(`${name}: at the pose, waiting for the rooms`);
    await page.waitForFunction(() => window.canalRecallGame?.vectorMap?._threeBuildings?.roomKit?.root.children.some(m => m.count > 0), null, { timeout: 400_000, polling: 1000 });
    await page.waitForTimeout(Number(opt('warm', '20')) * 1000);
    const r = await page.evaluate(async count => {
      const tb = window.canalRecallGame.vectorMap._threeBuildings, kit = tb.roomKit, host = window.canalRecallGame.vectorMap.host;
      const gl = host.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), BLOCK = 10, SKIP = 3;
      const cpu = { on: [], off: [] }, gpu = { on: [], off: [] }, waiting = [], next = () => new Promise(r => setTimeout(r, 8));
      const set = on => { tb.roomKit = on ? kit : null; kit.root.visible = on; };
      let triangles = 0, draws = 0;
      kit.root.traverse(m => { if (m.count > 0 && m.geometry) { const g = m.geometry; triangles += (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3 * m.count; draws++; } });
      for (let i = 0; i < count; i++) {
        const mode = Math.floor(i / BLOCK) % 2 ? 'off' : 'on'; set(mode === 'on');
        if (i % BLOCK < SKIP) { host.redraw(); await next(); continue; }
        const q = ext && gl.createQuery(); if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        const t = performance.now(); host.redraw(); cpu[mode].push(performance.now() - t);
        if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); waiting.push({ q, mode }); }
        await next();
      }
      set(true);
      for (let k = 0; k < 100 && waiting.some(w => !w.done); k++) {
        await new Promise(r => setTimeout(r, 30));
        for (const w of waiting) if (!w.done && gl.getQueryParameter(w.q, gl.QUERY_RESULT_AVAILABLE)) { w.done = true; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu[w.mode].push(gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6); }
      }
      const pick = (a, f) => a.length ? +[...a].sort((x, y) => x - y)[Math.floor(a.length * f)].toFixed(3) : null;
      const both = t => ({ frame: pick(t.on, 0.5), frameP95: pick(t.on, 0.95), without: pick(t.off, 0.5), rooms: t.on.length && t.off.length ? +(pick(t.on, 0.5) - pick(t.off, 0.5)).toFixed(3) : null, samples: t.on.length });
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      return { triangles: Math.round(triangles), draws, renderer: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER), cpuMs: both(cpu), gpuMs: both(gpu) };
    }, n);
    console.log(JSON.stringify({ round, build: name, ...r }));
    if (shots && round === 1) await page.screenshot({ path: path.join(shots, `${name}.jpg`), type: 'jpeg', quality: 85 });
    await page.close();
  }
} finally { await browser.close(); }
