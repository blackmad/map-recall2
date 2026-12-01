// The roads sampler (lane roads-first 2026-11-30), an init script for scripts/perf/free-ride-hitches.mjs and
// roads-first-shots.mjs: page clock from navigation, read by freeRideHitches.ts roadsSummary.
// Roads arrival (lane roads-first 2026-11-30, David: "page in the road faster"), page clock from navigation: every 100 ms
// what the own ground draws under, ahead of and around the rider (freeRideHitches.ts roadsSummary). A point's roads:
// 3 its cell installed and dissolved in, 2 a roads-first stand-in (`og.roadsFirstAt`, absent before that lane), 1 a far
// block part drawn there (coarse streets), 0 nothing but the flat overview.
const RS = window.__roads = window.__roads || { rows: [], reveal: null, teleports: [], rideAt: null };
{
  let last = null;
  const id = setInterval(() => {
    const g = window.canalRecallGame, og = g?.vectorMap?._ownGround, t = performance.now();
    if (RS.reveal == null && g?.state === 4 && g.freeRide && (!g.camera || !g.camera.introOverview)) RS.reveal = t;
    if (RS.rows.length > 12000) { clearInterval(id); return; }
    try {
      if (!og?.centre || !og.ready) { RS.rows.push([Math.round(t), -1]); return; }
      const st = og.store, [cx, cy] = og.centre;
      const farAt = k => { for (const f of og.far.values()) { const m = f.parts.get(k); if (m?.visible) return true; } return false; };
      const memo = new Map();
      const atKey = k => {
        let v = memo.get(k);
        if (v == null) { v = og.resident.has(k) && !og.fading.has(k) ? 3 : og.roadsFirstAt?.(k) ? 2 : farAt(k) ? 1 : 0; memo.set(k, v); }
        return v;
      };
      const at = (x, y) => atKey(st.cellAt(x, y));
      // Motion from the ground's own centre (local metres), over >= 300 ms.
      let dir = null, speed = 0;
      if (!last) last = [t, cx, cy, null, 0];
      else if (t - last[0] >= 300) { const dx = cx - last[1], dy = cy - last[2], d = Math.hypot(dx, dy); speed = d / ((t - last[0]) / 1000); dir = d > 1 ? [dx / d, dy / d] : null; last = [t, cx, cy, dir, speed]; }
      else { dir = last[3]; speed = last[4]; }
      if (speed < 1) dir = null;
      // Metres along a direction until the first point under `min` (20 m steps, to 600 m).
      const reach = (ux, uy, min) => { for (let s = 0; s <= 600; s += 20) if (at(cx + ux * s, cy + uy * s) < min) return s; return 600; };
      const aheadFull = dir ? reach(dir[0], dir[1], 3) : -1, aheadAny = dir ? reach(dir[0], dir[1], 2) : -1;
      let round = 600; for (let a = 0; a < 8; a++) round = Math.min(round, reach(Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4), 3));
      // The view's ground: a 21 x 21 grid over the ring the view wants (radiusM, at most 2 km) round the look-at.
      const f = og.focus ?? og.centre, R = Math.min(2000, og.radiusM || 1400);
      let full = 0, any = 0, far = 0, n = 0;
      for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const v = at(f[0] + R * i / 10, f[1] + R * j / 10); n++; if (v >= 3) full++; if (v >= 2) any++; if (v === 1) far++; }
      const key = st.cellAt(cx, cy), block = st.constructor.neighbours(key).filter(k => og.wantedKeys?.has(k));
      let aerial = 0; try { aerial = g.vectorMap.extras?.trees?.aerial?.() ? 1 : 0; } catch { aerial = 0; }
      // [t, rider, 3x3 without full ground, 3x3 without roads, ahead full m, ahead any m, round full m, view full, view any, view far, aerial, speed m/s, pending]
      RS.rows.push([Math.round(t), atKey(key), block.filter(k => atKey(k) < 3).length, block.filter(k => atKey(k) < 2).length, aheadFull, aheadAny, round, +(full / n).toFixed(3), +(any / n).toFixed(3), +(far / n).toFixed(3), aerial, +speed.toFixed(1), og.pending.size]);
    } catch { RS.rows.push([Math.round(t), -1]); }
  }, 100);
}
