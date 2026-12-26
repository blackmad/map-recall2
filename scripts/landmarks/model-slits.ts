/**
 * Slits in the walls of the models: narrow places on a house front where a rider looks into or through a model because no wall
 * stands there (note db01db2e, Kinkerstraat 206-242: 1.8 m of front missing between two houses whose outlines touch).
 * `check:house-slits` judges only the houses the city mesher draws; this looks at the models.
 *
 *   npm run check:model-slits                       # every model; fails on a slit that is not in model-slits.known.json
 *   npm run check:model-slits -- --id=a,b           # some models
 *   npm run check:model-slits -- --out=file.json    # and write what was found (`ends` and `view` are what closed-slits.json takes)
 *   npm run check:model-slits -- --update           # lower the known list; it never grows
 *
 * To close one: look at the place, copy its `ends` and `view` into closed-slits.json (close-slits.ts), rebuild the model.
 *
 * A model is cut level at several heights. Along every outline edge on the outside of the model, lines of sight every STEP go
 * in straight and at ANGLES to either side (a step in the wall without its short side shows only at an angle: the Kinkerstraat).
 * A slit is a run of at most MAX_M where the first face is more than DEEP_M behind the wall on either side, or is the back of a
 * wall, between two walls that simply stop there (no piece joins their ends), at every height the house reaches (MIN_HEIGHTS
 * or more) over the ground storey (so a passage does not count), in a wall that at least SEEN_MIN metres of street look at. A
 * recess has its end wall within DEEP_M and is none.
 */
import fs from 'node:fs';
import path from 'node:path';
import {allSpecs, buildingsIn, ROOT, touching} from '../lib/placedFootprints';
import {placedSoup, seen, SEEN_MIN} from './blank-walls';

const OUT_M = 1.2, DEEP_M = 3, EVEN_M = 0.8, MIN_M = 0.06, MAX_M = 1.5, STEP = 0.03, MIN_HEIGHTS = 3, ANGLES = [0, 50, -50], OVER_M = 1.5, JOIN_M = 0.04, STOP_M = 0.2, HEIGHTS = [4.6, 6, 7.5, 9, 10.5];
const KY = 110_574, arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
type P = [number, number];
const inRing = (x: number, y: number, r: P[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
export interface Slit {id: string; pand: string; at: P; widthM: number; heights: number[]; bearing: number; seenM: number; street: string; angle: number; /** towards the eye that sees through it, east and south */ view: P; /** the two wall ends, metres east and south of the model's anchor */ ends: [P, P]}

const only = arg('id')?.split(','), found: Slit[] = []; let n = 0;
for (const spec of allSpecs()) {
  if (only && !only.includes(spec.id)) continue;
  const file = path.join(ROOT, 'public/canal-drive/models', `${spec.id}.glb`); if (!fs.existsSync(file) || !spec.suppressOsmIds?.length) continue;
  let placed; try { placed = await placedSoup(spec, file); } catch (e) { console.log('skipped', spec.id, String(e).slice(0, 80)); continue; }
  n++;
  const {positions: V, indices: I} = placed.soup, [lng, lat] = placed.anchor, kx = 111_320 * Math.cos(lat * Math.PI / 180);
  let R = 0; for (let i = 0; i < V.length; i += 3) R = Math.max(R, Math.hypot(V[i], V[i + 2]));
  const s = (R + 5) / 60_000, win = {w: lng - s, e: lng + s, s: lat - s, n: lat + s}, own = new Set(spec.suppressOsmIds);
  const near = touching(buildingsIn(win), win).map(b => ({id: b.id, h: b.height ?? 8, own: own.has(b.id), rings: b.rings.map(r => r.map(p => [(p[0] - lng) * kx, (lat - p[1]) * KY] as P))}));
  const inside = (x: number, y: number) => near.some(b => b.rings.some(r => inRing(x, y, r)));
  const flip = spec.mirror ? -1 : 1, cuts = HEIGHTS.map(y => { const out: number[][] = [];
    for (let i = 0; i < I.length; i += 3) { const q: P[] = [];
      for (let k = 0; k < 3; k++) { const a = I[i + k] * 3, b = I[i + (k + 1) % 3] * 3, ya = V[a + 1] - y, yb = V[b + 1] - y; if ((ya < 0) === (yb < 0)) continue; const f = ya / (ya - yb); q.push([V[a] + (V[b] - V[a]) * f, V[a + 2] + (V[b + 2] - V[a + 2]) * f]); }
      if (q.length !== 2) continue;
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], e = [V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]], g = [V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]];
      out.push([...q[0], ...q[1], (e[1] * g[2] - e[2] * g[1]) * flip, (e[0] * g[1] - e[1] * g[0]) * flip]); }
    return out; });
  // Where a wall simply stops: an end of a cut that touches no other piece of the model. A closed model has none.
  const loose = cuts.map(c => { const G = 1, grid = new Map<string, number[]>(), key = (x: number, y: number) => `${Math.floor(x / G)},${Math.floor(y / G)}`;
    c.forEach(([ax, ay, bx, by], i) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / G * 2)), had = new Set<string>(); for (let k = 0; k <= n; k++) { const q = key(ax + (bx - ax) * k / n, ay + (by - ay) * k / n); if (!had.has(q)) { had.add(q); (grid.get(q) ?? grid.set(q, []).get(q)!).push(i); } } });
    const ends: P[] = [];
    c.forEach(([ax, ay, bx, by], i) => { if (Math.hypot(bx - ax, by - ay) < 0.02) return; for (const [x, y] of [[ax, ay], [bx, by]]) { let joined = false;
      for (let dx = -1; dx <= 1 && !joined; dx++) for (let dy = -1; dy <= 1 && !joined; dy++) for (const j of grid.get(key(x + dx * G, y + dy * G)) ?? []) { if (j === i) continue; const [px, py, qx, qy] = c[j], l2 = (qx - px) ** 2 + (qy - py) ** 2; if (l2 < 4e-4) continue; const t = Math.min(1, Math.max(0, ((x - px) * (qx - px) + (y - py) * (qy - py)) / l2)); if (Math.hypot(px + (qx - px) * t - x, py + (qy - py) * t - y) < JOIN_M) { joined = true; break; } }
      if (!joined) ends.push([x, y]); } });
    return ends; });
  for (const b of near) if (b.own) for (const r of b.rings) for (let i = 0; i + 1 <= r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1.5) continue;
    const u: P = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; let nx = u[1], ny = -u[0]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (r.length > 2 && inRing(mx + nx * 0.1, my + ny * 0.1, r)) { nx = -nx; ny = -ny; }
    if ([0.1, 0.5, 0.9].some(f => inside(p[0] + u[0] * L * f + nx * 0.6, p[1] + u[1] * L * f + ny * 0.6))) continue;
    for (const angle of ANGLES) { const tan = Math.tan(angle * Math.PI / 180), runs = new Map<string, {a: number; b: number; hs: number[]; ends: [P, P]}>();
    HEIGHTS.forEach((y, h) => { if (y > b.h - 1.5) return;
      const N = Math.floor((L + 2 * OVER_M) / STEP), best = new Float32Array(N).fill(-Infinity), hit = new Uint8Array(N);
      for (const [ax, ay, bx, by, fx, fy] of cuts[h]) {
        const da = (ax - p[0]) * nx + (ay - p[1]) * ny, db = (bx - p[0]) * nx + (by - p[1]) * ny, sa = OVER_M + (ax - p[0]) * u[0] + (ay - p[1]) * u[1] - da * tan, sb = OVER_M + (bx - p[0]) * u[0] + (by - p[1]) * u[1] - db * tan;
        const lo = Math.max(0, Math.ceil((Math.min(sa, sb) - 0.01) / STEP - 0.5)), hi = Math.min(N - 1, Math.floor((Math.max(sa, sb) + 0.01) / STEP - 0.5));
        for (let k = lo; k <= hi; k++) { const f = Math.abs(sb - sa) < 1e-6 ? 0 : ((k + 0.5) * STEP - sa) / (sb - sa), d = da + (db - da) * Math.min(1, Math.max(0, f)); if (d < OUT_M && d > best[k] - 0.02) { const looks = (fx * nx + fy * ny) + (fx * u[0] + fy * u[1]) * tan > 0 ? 1 : 0; hit[k] = d > best[k] + 0.02 ? looks : hit[k] | looks; best[k] = Math.max(best[k], d); } }
      }
      // The wall line just beside a run: the frontmost good face within 30 cm of it.
      const beside = (k: number, to: number) => { let m = -Infinity; for (let j = 1; j <= 10; j++) { const q = k + to * j; if (q >= 0 && q < N && hit[q]) m = Math.max(m, best[q]); } return m; };
      for (let k = 0; k < N; k++) { const l = beside(k, -1); if (!Number.isFinite(l)) continue;
        const open = (j: number, line: number) => !hit[j] || best[j] < line - DEEP_M, line0 = l; if (!open(k, line0)) continue;
        let e = k; while (e < N && open(e, line0)) e++;
        const w = (e - k) * STEP, r2 = beside(e - 1, 1);
        // both ends of the run lie where a wall stops
        const stop = (j: number, line: number): P | undefined => { const t = j * STEP - OVER_M + line * tan, x = p[0] + u[0] * t + nx * line, y = p[1] + u[1] * t + ny * line; let hit: P | undefined, near = STOP_M; for (const q of loose[h]) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < near) { near = d; hit = q; } } return hit; }, from = stop(k, line0), to = stop(e, r2);
        if (w >= MIN_M && w <= MAX_M && from && to && Math.hypot(from[0] - to[0], from[1] - to[1]) >= MIN_M && Math.abs(r2 - line0) < EVEN_M && Math.abs(line0) < OUT_M) { const key = `${Math.round((k + e) / 2 * STEP / 0.5)}`, g = runs.get(key) ?? runs.set(key, {a: k * STEP - OVER_M, b: e * STEP - OVER_M, hs: [], ends: [from, to]}).get(key)!; g.hs.push(y); g.a = Math.max(g.a, k * STEP - OVER_M); g.b = Math.min(g.b, e * STEP - OVER_M); }
        k = e; }
    });
    for (const g of runs.values()) if (g.hs.length >= Math.max(MIN_HEIGHTS, HEIGHTS.filter(y => y <= b.h - 1.5).length) && g.b - g.a >= MIN_M) { const m = (g.a + g.b) / 2, bearingDeg = (Math.atan2(nx, -ny) * 180 / Math.PI + 360) % 360;
      const at: P = [+(lng + (p[0] + u[0] * m) / kx).toFixed(6), +(lat - (p[1] + u[1] * m) / KY).toFixed(6)];
      if (found.some(f => f.id === spec.id && Math.hypot((f.at[0] - at[0]) * kx, (f.at[1] - at[1]) * KY) < 0.8)) continue;
      const look = seen(spec, placed.anchor, [{centre: [p[0] + u[0] * m, 7, p[1] + u[1] * m], widthM: 1, heightM: 6, bottomM: 4, areaM2: 6, bearingDeg} as never], true)[0]; if (look.seenM < SEEN_MIN) continue;
      found.push({id: spec.id, pand: b.id, at, widthM: +(g.b - g.a).toFixed(2), heights: g.hs, bearing: Math.round(bearingDeg), seenM: look.seenM, street: look.street, angle, view: [+(nx + u[0] * tan).toFixed(4), +(ny + u[1] * tan).toFixed(4)], ends: g.ends.map(q => q.map(v => +v.toFixed(3))) as [P, P]}); }
    }
  }
}
found.sort((a, b) => b.widthM * b.heights.length - a.widthM * a.heights.length);
const KNOWN = path.join(import.meta.dirname, 'model-slits.known.json'), known = JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as Record<string, {slits: number; why: string}>;
const count = (id: string) => found.filter(f => f.id === id).length, over = [...new Set(found.map(f => f.id))].filter(id => count(id) > (known[id]?.slits ?? 0));
for (const f of found) if (only || over.includes(f.id)) console.log(`${f.id}  ${f.widthM} m at ${f.heights.join('/')} m, faces ${f.bearing}, seen from ${f.seenM} m of ${f.street || 'a path'}, ${f.at[1]},${f.at[0]} (${f.pand.slice(-9)})`);
console.log(`${n} models, ${found.length} slits on ${new Set(found.map(f => f.id)).size} models`);
if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify(found, null, 1));
if (process.argv.includes('--update') && !only) fs.writeFileSync(KNOWN, JSON.stringify(Object.fromEntries(Object.entries(known).map(([id, k]) => [id, {...k, slits: Math.min(k.slits, count(id))}] as const).filter(([, k]) => k.slits)), null, 1) + '\n');
if (over.length) { console.error(`A wall is missing on ${over.join(', ')}: look at each place and close it in closed-slits.json (close-slits.ts).`); process.exitCode = 1; }
