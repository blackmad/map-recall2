// GPU cost by layer, and what the long frames are (lane desktop-gpu, 2026-11-28). A --probe for desktop-power.mjs:
//
//   PORT=<port> CANAL_PW_TIMING=1 /tmp/canal-pw.sh node scripts/perf/desktop-power.mjs out.json --warm 20 --ride 200 \
//     --qs 'engine=own&gpuProbe=layers' --probe scripts/perf/gpu-layers-probe.js
//   ... --ride 40 --qs 'engine=own&gpuProbe=hitch' --probe scripts/perf/gpu-layers-probe.js
//
// gpuProbe=layers: in-page A/B on one riding page. Arms switch every `gpuWin` s (default 3; the first `gpuDrop` s after
// a switch, default 1, are left out: timer results lag a few frames and a hidden layer changes the shadow casters, so the
// shadow map redraws). Every arm window is followed by a base window, so the ride's own drift lands on both; the arm's
// cost is (base neighbours' GPU ms/frame) − (arm's GPU ms/frame), over `gpuReps` (default 3) shuffled rounds.
// An arm hides layers by making their shared-frame participant's beforeRender answer false after it ran (its CPU work
// and installs go on; it is drawn in neither the main nor the shadow pass), or by hiding named children of a
// participant's root for the frame, or by switching the sun's shadow map / the post pass off.
//
// gpuProbe=hitch: no toggles. Per drawn frame: start, CPU ms inside FrameHost._render, GPU ms (TIME_ELAPSED, matched by
// query), bytes handed to GL (buffer + texture uploads) and program links since the last frame; and Chrome's
// long-animation-frame entries (script attribution). Each drawn-frame gap over 34 ms is classed: main-thread (a LoAF or
// render CPU explains it), gpu (the frames' GPU time explains it, main thread idle), or other.
(() => {
  const qs = new URLSearchParams(location.search), mode = qs.get('gpuProbe') || 'layers';
  const vm = canalRecallGame.vectorMap, sf = vm._sharedFrame, host = vm.host, gl = host.renderer.getContext();
  const P = window.__gpuProbe = { mode, frames: [], loaf: [], windows: [] };
  // Upload bytes and program links, counted from now.
  const up = P.up = { bytes: 0, links: 0, bySite: {}, byStack: {} };
  const bytesOf = a => { for (const x of a) { if (x && typeof x === 'object' && 'byteLength' in x) return x.byteLength; } return 0; };
  const proto = Object.getPrototypeOf(gl);
  for (const name of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D']) {
    const o = proto[name]; if (!o || o.__gp) continue;
    const f = function (...a) {
      let b = bytesOf(a);
      if (!b && name === 'bufferData' && typeof a[1] === 'number') b = a[1];
      if (!b && /^tex(Sub)?Image2D$/.test(name)) { const img = a[a.length - 1]; if (img && img.width) b = img.width * img.height * 4; }
      up.bytes += b; up.bySite[name] = (up.bySite[name] || 0) + b;
      // Who uploads: the first frames outside three's own bundle, for calls of 64 KB and up.
      if (b >= 65536) { const st = (new Error().stack || '').split('\n').slice(2).map(l => l.trim().replace(/^at /, '').replace(/\?[^:)]*/, '').replace(/https?:\/\/[^/]+\/[^)]*\//, '')).filter(l => !/^(Object\.|f |f$)|three(-[a-z0-9]+)?\.bundle/.test(l)).slice(0, 3).join(' < '); const e = up.byStack[st] ||= [0, 0]; e[0]++; e[1] += b; }
      return o.apply(this, a);
    };
    f.__gp = true; proto[name] = f;
  }
  const link = proto.linkProgram; if (!link.__gp) { proto.linkProgram = function (...a) { up.links++; return link.apply(this, a); }; proto.linkProgram.__gp = true; }

  // Frame records, GPU time matched through the query object desktop-power begins inside _render.
  const T = window.__gpuT; let idx = 0, lastBytes = 0, lastLinks = 0, curFrame = null;
  const pend = T.pending.push.bind(T.pending);
  T.pending.push = q => { if (curFrame) q.__gpFrame = curFrame; return pend(q); };
  const gqp = gl.getQueryParameter.bind(gl);
  gl.getQueryParameter = (q, pname) => { const v = gqp(q, pname); if (pname === gl.QUERY_RESULT && q.__gpFrame) q.__gpFrame.gpu = v / 1e6; return v; };
  const render = host._render;
  host._render = function () {
    const f = { i: idx++, t: performance.now(), cpu: 0, gpu: null, bytes: up.bytes - lastBytes, links: up.links - lastLinks, arm: P.arm ?? null };
    lastBytes = up.bytes; lastLinks = up.links; curFrame = f;
    const sh0 = sf.shadowRedraws;
    try { return render.call(this); } finally { f.cpu = performance.now() - f.t; f.sh = sf.shadowRedraws - sh0; curFrame = null; P.frames.push(f); }
  };
  try {
    new PerformanceObserver(list => { for (const e of list.getEntries()) P.loaf.push({ t: e.startTime, d: e.duration, block: e.blockingDuration, renderStart: e.renderStart, scripts: (e.scripts || []).filter(s => s.duration > 4).map(s => ({ d: +s.duration.toFixed(1), inv: String(s.invoker || '').slice(0, 80), fn: s.sourceFunctionName, url: String(s.sourceURL || '').split('/').pop().replace(/\?.*/, ''), at: s.sourceCharPosition, kind: s.invokerType })) }); })
      .observe({ type: 'long-animation-frame', buffered: false });
  } catch (_) { P.loafUnsupported = true; }

  if (mode === 'layers') {
    const entries = sf.registry.all(), byId = new Map(entries.map(e => [e.id, e.participant.participant]));
    const hideIds = new Set(), hideKids = []; // [{ id, test }]
    const hiddenNow = new Set();
    for (const [id, part] of byId) {
      const br = part.beforeRender;
      part.beforeRender = function (ctx) {
        const r = br ? br.call(this, ctx) : undefined;
        if (hideIds.has(id)) return false;
        if (hideKids.length) readEye();
        for (const h of hideKids) if (h.id === id) for (const c of part.root.children) if (c.visible && h.test(c)) { c.visible = false; hiddenNow.add(c); }
        return r;
      };
    }
    const restoreKids = () => { for (const c of hiddenNow) c.visible = true; hiddenNow.clear(); };
    // Kids hidden by the probe come back after every frame, so a participant that never touches their visibility keeps it.
    host.on('render', restoreKids);
    const kid = (id, re) => ({ kids: [{ id, test: c => re.test(c.name || c.type) }] });
    // Distances from the eye (world units of the shared frame are metres): the eye from the inverse of clipFromWorld,
    // a child's nearest point from its bounding sphere, kept in its participant root's local space (computed once).
    const THREE = sf.THREE, eye = new THREE.Vector3(), v4 = new THREE.Vector4(), box = new THREE.Box3(), sph = new THREE.Sphere(), inv = new THREE.Matrix4(), cache = new WeakMap();
    const readEye = () => { v4.set(0, 0, 1, 0).applyMatrix4(sf.camera.projectionMatrixInverse); if (Math.abs(v4.w) > 1e-12) eye.set(v4.x / v4.w, v4.y / v4.w, v4.z / v4.w); return eye; };
    P.readEye = () => readEye().toArray().map(x => +x.toFixed(1));
    const nearest = (c, root) => {
      let e = cache.get(c);
      if (!e) {
        box.setFromObject(c); if (box.isEmpty()) return Infinity;
        box.getBoundingSphere(sph); inv.copy(root.matrixWorld).invert();
        const s = root.matrixWorld.getMaxScaleOnAxis();
        e = { c: sph.center.clone().applyMatrix4(inv), r: sph.radius / s }; cache.set(c, e);
      }
      const w = e.c.clone().applyMatrix4(root.matrixWorld);
      return Math.max(0, w.distanceTo(eye) - e.r * root.matrixWorld.getMaxScaleOnAxis());
    };
    const far = (id, re, m) => ({ kids: [{ id, test: c => re.test(c.name || c.type) && nearest(c, byId.get(id).root) > m }], eye: true });
    // Shadow pass only: casters whose nearest point is beyond m metres leave the shadow map (notch 1 of the plan).
    const sm = sf.renderer?.shadowMap ?? host.renderer.shadowMap, smRender = sm.render;
    let shadowFarM = 0, shadowKeep = false; const meshNear = new WeakMap();
    const meshDist = o => { let e = meshNear.get(o); if (!e) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); e = g.boundingSphere; meshNear.set(o, e); } if (!e) return 0; sph.copy(e).applyMatrix4(o.matrixWorld); return Math.max(0, sph.center.distanceTo(eye) - sph.radius); };
    sm.render = function (...a) {
      if (shadowKeep) return; // the map from the last redraw stays: what a redraw costs
      if (!shadowFarM) return smRender.apply(this, a);
      readEye(); const off = [];
      sf.scene.traverseVisible(o => { if (o.isMesh && o.castShadow && o.visible && !o.isInstancedMesh && meshDist(o) > shadowFarM) { o.visible = false; off.push(o); } });
      try { return smRender.apply(this, a); } finally { for (const o of off) o.visible = true; P.shadowFarHidden = off.length; }
    };
    const ARMS = {
      base: {},
      'far city (engine-overview)': { ids: ['engine-overview'] },
      'own ground + water': { ids: ['own-ground'] },
      'facades: all': { ids: ['facades'] },
      'facades: baked coarse cells': kid('facades', /^baked/),
      'facades: chunks (near/detail)': kid('facades', /^(?!baked)/),
      landmarks: { ids: ['landmarks'] },
      trees: { ids: ['trees'] },
      'small layers (cycle, hoods, transit, furniture, roofs, artis, marker)': { ids: ['engine-cycle', 'engine-hoods', 'engine-transit', 'street-furniture', 'pyramidal-roofs', 'artis', 'highlight-marker'] },
      'overlay (player vehicles)': { ids: ['player-bike-3d', 'player-ferry-3d', 'player-boat-3d', 'player-transit-3d'] },
      'sun shadow map': { shadows: false },
      'post pass': { post: false },
      'landmarks beyond 300 m': far('landmarks', /^Group$/, 300),
      'landmarks beyond 600 m': far('landmarks', /^Group$/, 600),
      'baked cells beyond 600 m': far('facades', /^baked/, 600),
      'shadow casters beyond 150 m (shadow pass)': { shadowFarM: 150 },
      'shadow map redraws (last map kept)': { shadowKeep: true },
    };
    const only = qs.get('gpuArms'); const names = Object.keys(ARMS).filter(n => n !== 'base' && (!only || only.split(',').some(s => s.startsWith('=') ? n === s.slice(1) : n.includes(s))));
    const post = host.hooks.post;
    const apply = name => {
      const a = ARMS[name];
      hideIds.clear(); for (const id of a.ids || []) hideIds.add(id);
      hideKids.length = 0; hideKids.push(...(a.kids || []));
      sf.shadowsOn = a.shadows !== false;
      shadowFarM = a.shadowFarM || 0; shadowKeep = !!a.shadowKeep;
      host.hooks.post = a.post === false ? null : post;
      P.arm = name;
    };
    const WIN = Number(qs.get('gpuWin') || 3) * 1000, DROP = Number(qs.get('gpuDrop') || 1) * 1000, REPS = Number(qs.get('gpuReps') || 3);
    let s = 0x2468ace; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
    const plan = [];
    for (let r = 0; r < REPS; r++) { const order = names.slice().sort(() => rnd() - 0.5); for (const n of order) plan.push(n, 'base'); }
    P.plan = plan.length; P.planS = plan.length * WIN / 1000;
    window.__gpuProbeArmNames = () => names;
    window.__gpuProbeSetArm = name => apply(name);
    let k = qs.get('gpuDrive') === 'node' ? plan.length : 0;
    const step = () => {
      if (k >= plan.length) { apply('base'); P.done = true; return; }
      const name = plan[k++], t0 = performance.now(); apply(name);
      setTimeout(() => { P.windows.push({ arm: name, from: t0 + DROP, to: t0 + WIN }); step(); }, WIN);
    };
    step();
  }

  window.__probeRead = () => {
    const fr = P.frames, q = (v, p) => { const x = v.slice().sort((a, b) => a - b); return x.length ? +x[Math.min(x.length - 1, Math.floor(x.length * p))].toFixed(2) : null; };
    const out = { mode, eye: P.readEye?.(), shadowFarHidden: P.shadowFarHidden ?? null, frames: fr.length, upload: { MBperS: null, bySiteMB: Object.fromEntries(Object.entries(up.bySite).map(([k, v]) => [k, +(v / 1048576).toFixed(1)])), links: up.links, byStackMB: Object.entries(up.byStack).sort((a, b) => b[1][1] - a[1][1]).slice(0, 12).map(([k, v]) => [k, v[0], +(v[1] / 1048576).toFixed(1)]) }, loafUnsupported: !!P.loafUnsupported };
    const span = fr.length > 1 ? (fr[fr.length - 1].t - fr[0].t) / 1000 : 1;
    out.upload.MBperS = +(up.bytes / 1048576 / span).toFixed(2);
    out.shadowRedrawShare = fr.length ? +(fr.filter(f => f.sh > 0).length / fr.length).toFixed(3) : null;
    { const a = fr.filter(f => f.sh > 0 && f.gpu != null), b = fr.filter(f => !f.sh && f.gpu != null), m = v => v.length ? +(v.reduce((x, y) => x + y.gpu, 0) / v.length).toFixed(2) : null; out.gpuWithShadowRedraw = m(a); out.gpuWithoutShadowRedraw = m(b); }
    if (mode === 'layers') {
      const win = P.windows.map(w => { const f = fr.filter(x => x.t >= w.from && x.t < w.to && x.gpu != null); const g = f.map(x => x.gpu); return { arm: w.arm, n: f.length, gpu: g.length ? g.reduce((a, b) => a + b, 0) / g.length : null, p50: q(g, 0.5), cpu: f.length ? f.reduce((a, b) => a + b.cpu, 0) / f.length : null, fps: f.length / ((w.to - w.from) / 1000) }; });
      const res = {};
      win.forEach((w, i) => {
        if (w.arm === 'base' || w.gpu == null) return;
        const nb = [win[i - 1], win[i + 1]].filter(x => x && x.arm === 'base' && x.gpu != null);
        if (!nb.length) return;
        const base = nb.reduce((a, b) => a + b.gpu, 0) / nb.length, baseCpu = nb.reduce((a, b) => a + b.cpu, 0) / nb.length;
        const baseP50 = nb.reduce((a, b) => a + b.p50, 0) / nb.length;
        (res[w.arm] ||= []).push({ savedP50: +(baseP50 - w.p50).toFixed(2), base: +base.toFixed(2), arm: +w.gpu.toFixed(2), saved: +(base - w.gpu).toFixed(2), savedPct: +((base - w.gpu) / base * 100).toFixed(1), cpuSaved: +(baseCpu - w.cpu).toFixed(2), n: w.n });
      });
      const med = a => { const x = a.slice().sort((p, r) => p - r); return x.length ? x[Math.floor(x.length / 2)] : null; };
      out.table = Object.entries(res).map(([arm, v]) => ({ arm, reps: v.length, baseMs: +med(v.map(x => x.base)).toFixed(2), savedMs: +med(v.map(x => x.saved)).toFixed(2), savedPct: +med(v.map(x => x.savedPct)).toFixed(1), range: [Math.min(...v.map(x => x.saved)), Math.max(...v.map(x => x.saved))].map(x => +x.toFixed(2)), cpuSavedMs: +med(v.map(x => x.cpuSaved)).toFixed(2), savedP50Ms: +med(v.map(x => x.savedP50)).toFixed(2), savedAll: v.map(x => x.saved) })).sort((a, b) => b.savedMs - a.savedMs);
      out.windows = win.map(w => ({ ...w, gpu: w.gpu == null ? null : +w.gpu.toFixed(2), cpu: w.cpu == null ? null : +w.cpu.toFixed(2), fps: +w.fps.toFixed(1) }));
      out.done = !!P.done; out.planS = P.planS;
    } else {
      const gaps = [];
      for (let i = 1; i < fr.length; i++) {
        const a = fr[i - 1], b = fr[i], gap = b.t - a.t;
        if (gap <= 34) continue;
        const lo = P.loaf.filter(l => l.t < b.t && l.t + l.d > a.t);
        const longest = lo.reduce((m, l) => Math.max(m, l.d), 0);
        const scripts = lo.flatMap(l => l.scripts).sort((x, y) => y.d - x.d).slice(0, 3);
        const scriptMs = lo.reduce((t, l) => t + l.scripts.reduce((u, s) => u + s.d, 0), 0);
        const gpu = Math.max(a.gpu ?? 0, b.gpu ?? 0);
        // Main thread: a long animation frame overlapping the gap whose script time or own render CPU fills most of it.
        let cls = 'other';
        if (a.cpu > 0.5 * gap || scriptMs > 0.5 * gap) cls = b.links || a.links ? 'main: shader link' : 'main: script';
        else if (longest > 0.6 * gap && !scripts.length) cls = 'main: no script (GC / style / GL sync)';
        else if (gpu > 0.6 * gap || gpu > 30) cls = 'gpu';
        gaps.push({ at: +((a.t - fr[0].t) / 1000).toFixed(2), gap: +gap.toFixed(1), cls, cpu: +a.cpu.toFixed(1), gpuA: a.gpu == null ? null : +a.gpu.toFixed(1), gpuB: b.gpu == null ? null : +b.gpu.toFixed(1), uploadKB: Math.round((b.bytes) / 1024), links: b.links, loafMs: +longest.toFixed(1), scriptMs: +scriptMs.toFixed(1), scripts });
      }
      const by = {}; for (const g of gaps) { const e = by[g.cls] ||= { n: 0, ms: 0 }; e.n++; e.ms += g.gap; }
      out.gaps34 = gaps.length; out.byClass = by; out.gaps = gaps;
      const g = fr.filter(f => f.gpu != null).map(f => f.gpu), c = fr.map(f => f.cpu);
      out.gpuP = { p50: q(g, 0.5), p95: q(g, 0.95), p99: q(g, 0.99), max: q(g, 1) }; out.cpuP = { p50: q(c, 0.5), p95: q(c, 0.95), p99: q(c, 0.99) };
      // Upload bytes per frame vs GPU time: the frames with the most bytes.
      const heavy = fr.filter(f => f.bytes > 256 * 1024 && f.gpu != null), light = fr.filter(f => f.bytes <= 16 * 1024 && f.gpu != null);
      const m = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null;
      out.uploadVsGpu = { heavyFrames: heavy.length, heavyGpu: m(heavy.map(f => f.gpu)), heavyCpu: m(heavy.map(f => f.cpu)), lightFrames: light.length, lightGpu: m(light.map(f => f.gpu)), lightCpu: m(light.map(f => f.cpu)) };
      // The top script owners across all LoAFs.
      const own = {}; for (const l of P.loaf) for (const s of l.scripts) { const k = `${s.fn || s.inv}@${s.url}`; own[k] = (own[k] || 0) + s.d; }
      out.loafOwners = Object.entries(own).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => [k, +v.toFixed(0)]);
      out.loafN = P.loaf.length;
    }
    return out;
  };
})();
