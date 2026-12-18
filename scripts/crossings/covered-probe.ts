// Covered-passage evidence (lane covered-passages 2026-12-18): for a point and the OSM ways under a structure, what the
// survey measures over each way and what the default drawing does there.
//
//   npx tsx scripts/crossings/covered-probe.ts <lng,lat> [wayId,…] [--r=60]
//
// Per way within r metres (or the listed ids): its tags; along it every metre the AHN dtm_05m and dsm_05m (NaN: no
// data, the void under a structure) and the stretch where the DSM stands over 2.5 m above the floor with no DTM
// under it (a roof: a passage through an embankment or under a wide structure); the BGT overbruggingsdeel and
// tunneldeel it passes under. Then the drawing (GroundStore, the worker's code path): the cuts near the point, and the
// riding height along the way against the relief (a rider climbing over the embankment, or riding a slot).
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { describeCut } from '../own-ground/probe-cuts.ts';
import { ahn, bgt, type LngLat } from './sources.ts';
import type { OsmWay } from '../../src/canalRecall/ownGround/osmGround.ts';

const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
const at = pos[0].split(',').map(Number) as LngLat;
const ids = (pos[1] ?? '').split(',').filter(Boolean).map(Number);
const R = Number(args.find(a => a.startsWith('--r='))?.slice(4) ?? 60);
const KX = 111320 * Math.cos((at[1] * Math.PI) / 180), KY = 110540;
const dist = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY);
const ROOT = 'public/data/extracts/amsterdam';
const fetchBytes = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(fetchBytes);
await store.init();
const [x0, y0] = toLocal(at[0], at[1]);
await store.prepareCell(store.cellAt(x0, y0));
const s = store.surface;
// The OSM ways of the cell and its neighbours.
const st = store as unknown as { osmCell(k: string): Promise<{ ways: OsmWay[] } | null> };
const ways = new Map<number, OsmWay>();
for (const k of GroundStore.neighbours(store.cellAt(x0, y0))) for (const w of (await st.osmCell(k))?.ways ?? []) ways.set(w.id, w);
const near = (w: OsmWay) => w.g.some((p, i) => i && segDist(at, w.g[i - 1], p) < R);
function segDist(p: LngLat, a: LngLat, b: LngLat): number {
  const ax = (a[0] - p[0]) * KX, ay = (a[1] - p[1]) * KY, bx = (b[0] - p[0]) * KX, by = (b[1] - p[1]) * KY, dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + dx * t, ay + dy * t);
}
const pick = ids.length ? ids.map(i => ways.get(i)).filter((w): w is OsmWay => !!w) : [...ways.values()].filter(w => near(w) && w.tags.highway && (w.tags.tunnel || Number(w.tags.layer) < 0 || w.tags.covered));
if (ids.length && pick.length < ids.length) console.log(`not in the extract: ${ids.filter(i => !ways.has(i)).join(', ')}`);
const pad = R / KX * 1.6, box = [at[0] - pad, at[1] - R / KY * 1.6, at[0] + pad, at[1] + R / KY * 1.6];
const [dtm, dsm] = await Promise.all([ahn('dtm_05m', box), ahn('dsm_05m', box)]);
const decks = [...await bgt('overbruggingsdeel', box), ...await bgt('tunneldeel', box)];
const inRing = (p: LngLat, r: LngLat[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
console.log(`${at.join(',')}: ${pick.length} ways (dtm ${dtm.url})`);
for (const w of pick) {
  // Every metre along the way, within R of the point.
  const pts: { p: LngLat; s: number }[] = [];
  let acc = 0;
  for (let i = 1; i < w.g.length; i++) {
    const a = w.g[i - 1], b = w.g[i], L = dist(a, b);
    for (let t = 0; t < L; t += 1) { const p: LngLat = [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]; if (dist(p, at) < R) pts.push({ p, s: acc + t }); }
    acc += L;
  }
  if (!pts.length) continue;
  const tags = Object.entries(w.tags).filter(([k]) => /^(highway|name|tunnel|bridge|layer|covered|level|width)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(' ');
  console.log(`\nway ${w.id} ${tags} (${acc.toFixed(0)} m long, ${pts.length} m within ${R} m)`);
  const floor = Math.min(...pts.map(q => dtm.at(q.p)).filter(z => z === z));
  const roofed = pts.map(q => { const t = dtm.at(q.p), m = dsm.at(q.p); return !(t === t) && m === m && m - floor > 2.5; });
  // Longest run of roofed metres (gaps of 2 m bridged).
  let best = [0, -1], run = -1, gap = 0;
  for (let i = 0; i < roofed.length; i++) {
    if (roofed[i]) { if (run < 0) run = i; gap = 0; if (i - run > best[1] - best[0]) best = [run, i]; } else if (run >= 0 && ++gap > 2) { run = -1; gap = 0; }
  }
  const prof = pts.map((q, i) => i % 3 ? '' : `${q.s.toFixed(0)}:${(dtm.at(q.p) === dtm.at(q.p) ? dtm.at(q.p).toFixed(1) : '·')}/${dsm.at(q.p) === dsm.at(q.p) ? dsm.at(q.p).toFixed(1) : '·'}`).filter(Boolean);
  console.log(`  dtm/dsm (NAP) every 3 m: ${prof.join(' ')}`);
  if (best[1] >= best[0]) {
    const a = pts[best[0]], b = pts[best[1]], roofZ = pts.slice(best[0], best[1] + 1).map(q => dsm.at(q.p)).filter(z => z === z).sort((u, v) => u - v);
    console.log(`  roofed (no DTM, DSM > floor + 2.5): ${(b.s - a.s + 1).toFixed(0)} m from s ${a.s.toFixed(0)} [${a.p.map(v => v.toFixed(6)).join(',')}] to s ${b.s.toFixed(0)} [${b.p.map(v => v.toFixed(6)).join(',')}], DSM median ${roofZ[roofZ.length >> 1].toFixed(2)}`);
    const ends = [a, b].map(e => { const z = [1, 2, 3, 4].flatMap(m => pts.filter(q => Math.abs(q.s - (e === a ? a.s - m : b.s + m)) < 0.5).map(q => dtm.at(q.p))).filter(z => z === z); return z.length ? Math.min(...z) : NaN; });
    console.log(`  floor at the portals (DTM 1-4 m outside): ${ends.map(z => z.toFixed(2)).join(' / ')}`);
    // The first listed way's passage as a record draft (the portals at the roof's ends, the floor just outside them).
    if (w === pick[0] && ids.length) {
      const under = pts.slice(best[0], best[1] + 1).filter(q => decks.some(d => d.coords.some(r => inRing(q.p, r))));
      const bgtIds = decks.filter(d => under.some(q => d.coords.some(r => inRing(q.p, r)))).map(d => `${d.collection} ${d.id} (h ${d.props.relatieve_hoogteligging}${d.props.type_overbruggingsdeel ? `, ${d.props.type_overbruggingsdeel}` : ''})`);
      const head = (u: LngLat, v: LngLat) => +((((Math.atan2((v[0] - u[0]) * KX, (v[1] - u[1]) * KY) * 180) / Math.PI) + 360) % 360).toFixed(1);
      console.log('DRAFT ' + JSON.stringify({ way: w.id, tags: w.tags, roofM: Math.round(b.s - a.s + 1), portals: [{ at: a.p.map(v => +v.toFixed(7)), headingDeg: head(a.p, b.p) }, { at: b.p.map(v => +v.toFixed(7)), headingDeg: head(b.p, a.p) }], floors: ends.map(z => +z.toFixed(2)), dsm: +roofZ[roofZ.length >> 1].toFixed(2), bgt: bgtIds, dtm: dtm.url, dsmUrl: dsm.url, climb: 0 }));
    }
  } else console.log('  no roofed stretch');
  const over = decks.filter(d => pts.some(q => d.coords.some(r => inRing(q.p, r))));
  for (const d of over) { const n = pts.filter(q => d.coords.some(r => inRing(q.p, r))).length; console.log(`  under BGT ${d.collection} ${d.id} (h ${d.props.relatieve_hoogteligging}, ${d.props.type_overbruggingsdeel ?? d.props.plus_type ?? ''}): ${n} m of the way`); }
  // The drawing: relief, riding height heading along, and the open cut floor.
  const dirAt = (i: number): [number, number] => { const a = toLocal(...pts[Math.max(0, i - 1)].p), b = toLocal(...pts[Math.min(pts.length - 1, i + 1)].p), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const draw = pts.map((q, i) => { const [x, y] = toLocal(q.p[0], q.p[1]); return { r: s.relief(x, y), z: s.heightForHeading(x, y, dirAt(i)), f: s.cutFloor(x, y, true) }; });
  console.log(`  drawn (relief/ride, scene z) every 3 m: ${draw.map((d, i) => i % 3 ? '' : `${pts[i].s.toFixed(0)}:${d.r.toFixed(1)}/${d.z.toFixed(1)}${d.f === d.f ? 'c' : ''}`).filter(Boolean).join(' ')}`);
  const zs = draw.map(d => d.z), climb = Math.max(...zs) - Math.max(zs[0], zs[zs.length - 1]);
  console.log(`  ride climbs ${climb.toFixed(2)} m over the higher end`);
  if (w === pick[0]) console.log(`CLIMB ${w.id} ${climb.toFixed(2)} along ${Math.max(...draw.map((d, i) => d.f === d.f ? -Infinity : d.z - Math.max(zs[0], zs[zs.length - 1]))).toFixed(2)}`);
}
const cuts = s.cuts.filter(c => c.x.some((cx, i) => Math.hypot(cx - x0, c.y[i] - y0) < R));
console.log(`\ncuts within ${R} m: ${cuts.length}`);
for (const c of cuts) console.log(`  ${describeCut(c)}${c.cover ? ` cover ${c.cover.from}-${c.cover.to} top ${c.cover.top.toFixed(2)}` : ''}`);
console.log(`scene datum NAP ${(s as unknown as { sceneDatumNAP?: number }).sceneDatumNAP ?? '?'}`);
