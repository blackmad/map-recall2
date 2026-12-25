// Every tunnel bore (tunnels.ts slots) is open from end to end: no drawn face stands across the rider's or the walker's way.
// Twenty side walls of raised tracks closed the Cuyperspassage (David 2026-12-22: "a lot of walls when you go through the tunnel").
//   node --import tsx scripts/own-ground/check-bores.ts [--only=<way>,…] [--write]   # --write records what is still blocked; it may only fall
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { isTunnelTags, rideableTags, type Cut } from '../../src/canalRecall/ownGround/tunnels.ts';

/** The height band of a rider over the floor, and how steep a face must be to be a wall (rise over run). */
const LOW_M = 0.6, HIGH_M = 1.9, STEEP = 2;
const KNOWN = 'scripts/own-ground/bores-known.json', only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',');
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init();
type Mesh = { positions: ArrayLike<number>; indices: ArrayLike<number> };
/** Stations (m) where a face crosses the line `off` metres left of the bore's middle, between its ends. */
function blocked(c: Cut, off: number, layers: Record<string, Mesh | undefined>): Map<number, string> {
  const out = new Map<number, string>(), n = c.x.length;
  for (const [layer, m] of Object.entries(layers)) { if (!m) continue; const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const v = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], x0 = Math.min(p[v[0]], p[v[1]], p[v[2]]), x1 = Math.max(p[v[0]], p[v[1]], p[v[2]]), y0 = Math.min(p[v[0] + 1], p[v[1] + 1], p[v[2] + 1]), y1 = Math.max(p[v[0] + 1], p[v[1] + 1], p[v[2] + 1]);
      if (x1 < c.bbox[0] || x0 > c.bbox[2] || y1 < c.bbox[1] || y0 > c.bbox[3]) continue;
      const ux = p[v[1]] - p[v[0]], uy = p[v[1] + 1] - p[v[0] + 1], uz = p[v[1] + 2] - p[v[0] + 2], wx = p[v[2]] - p[v[0]], wy = p[v[2] + 1] - p[v[0] + 1], wz = p[v[2] + 2] - p[v[0] + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, flat = Math.hypot(nx, ny);
      if (!(flat > STEEP * Math.abs(nz))) continue;
      for (let i = 3; i + 1 < n - 3; i++) {
        const dx = c.x[i + 1] - c.x[i], dy = c.y[i + 1] - c.y[i], l = Math.hypot(dx, dy) || 1, ax = c.x[i] - dy / l * off, ay = c.y[i] + dx / l * off;
        // Only a face that stands across the way: its normal within 45 degrees of it.
        if (Math.abs(nx * dx + ny * dy) / (flat * l) < 0.7) continue;
        if (Math.min(ax, ax + dx) > x1 + 0.1 || Math.max(ax, ax + dx) < x0 - 0.1 || Math.min(ay, ay + dy) > y1 + 0.1 || Math.max(ay, ay + dy) < y0 - 0.1) continue;
        for (const h of [LOW_M, (LOW_M + HIGH_M) / 2, HIGH_M]) {
          const oz = c.floor[i] + h, dz = c.floor[i + 1] - c.floor[i], den = nx * dx + ny * dy + nz * dz; if (Math.abs(den) < 1e-9) continue;
          const f = (nx * (p[v[0]] - ax) + ny * (p[v[0] + 1] - ay) + nz * (p[v[0] + 2] - oz)) / den; if (f < 0 || f >= 1) continue;
          const q = [ax + dx * f, ay + dy * f, oz + dz * f], side = (a: number, b: number) => { const ex = p[b] - p[a], ey = p[b + 1] - p[a + 1], ez = p[b + 2] - p[a + 2], gx = q[0] - p[a], gy = q[1] - p[a + 1], gz = q[2] - p[a + 2]; return (ey * gz - ez * gy) * nx + (ez * gx - ex * gz) * ny + (ex * gy - ey * gx) * nz; };
          const s0 = side(v[0], v[1]), s1 = side(v[1], v[2]), s2 = side(v[2], v[0]);
          if ((s0 >= 0 && s1 >= 0 && s2 >= 0) || (s0 <= 0 && s1 <= 0 && s2 <= 0)) { const at = Math.round(c.s[i] + l * f); if (h < HIGH_M || !out.has(at)) out.set(at, `${layer}${h < HIGH_M ? '' : ' (head height)'}`); }
        }
      }
    } }
  return out;
}
const seen = new Map<string, { at: string; foot: boolean; walls: Map<number, string> }>();
for (const key of [...store.roadCells].sort()) {
  const osm = await store.osmCell(key), tunnel = !!osm?.ways.some(w => isTunnelTags(w.tags) && rideableTags(w.tags) && (!only || only.includes(String(w.id)))); store.forgetCells(new Set());
  if (!tunnel) continue;
  const [x0, y0, x1, y1] = store.cellRect(key); store.evictRelief((x0 + x1) / 2, (y0 + y1) / 2, 2500);
  const input = await store.cellInput(key, 0), slots = (input.cuts ?? []).filter(c => c.kind === 'slot' && (!only || only.includes(String(c.way))));
  if (!slots.length) continue;
  const layers = buildCell(input).layers as unknown as Record<string, Mesh | undefined>;
  for (const c of slots) {
    const mid = c.x.length >> 1, e = seen.get(c.id) ?? { at: fromLocal(c.x[mid], c.y[mid]).reverse().map(v => v.toFixed(5)).join(), foot: !!c.foot, walls: new Map<number, string>() }; seen.set(c.id, e);
    for (const off of [0, ...(c.foot ? [c.foot.side * (c.foot.from + 1.5)] : [])]) for (const [s, layer] of blocked(c, off, layers)) e.walls.set(s, layer);
  }
}
const now = Object.fromEntries([...seen].filter(([, e]) => e.walls.size).map(([id, e]) => [id, e.walls.size]).sort()) as Record<string, number>, known: Record<string, number> = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) : {};
const shut = [...seen.values()].filter(e => [...e.walls.values()].some(v => !v.endsWith(')'))).length;
console.log(`${seen.size} bores, ${[...seen.values()].filter(e => e.foot).length} with a foot side; ${Object.keys(now).length} with something in the way: ${shut} across the lane, ${Object.keys(now).length - shut} only at head height (${HIGH_M} m)`);
for (const [id, n] of Object.entries(now)) { const worse = n > (known[id] ?? 0); console.log(`${worse ? 'FAIL' : 'open'} ${id} at ${seen.get(id)!.at}: ${n} in the way, at ${[...seen.get(id)!.walls].sort((a, b) => a[0] - b[0]).slice(0, 12).map(([m, layer]) => `${m} m ${layer}`).join(', ')}${worse && known[id] ? ` (was ${known[id]})` : ''}`); if (worse) process.exitCode = 1; }
for (const [id, n] of Object.entries(known)) if ((!only || only.some(o => id.includes(o))) && (now[id] ?? 0) < n) { console.log(`FAIL ${id}: ${now[id] ?? 0} now, ${n} recorded: lower it (--write)`); process.exitCode = 1; }
if (process.argv.includes('--write') && !only) { writeFileSync(KNOWN, `${JSON.stringify(now, null, 1)}\n`); process.exitCode = 0; }
