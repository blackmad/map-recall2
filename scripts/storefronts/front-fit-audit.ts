// Lane storefront-20261217 (feedback triage 2026-12-17, lane 1, classes a and e): every shop front the default walls
// path draws, city-wide, measured by src/canalRecall/frontFit.ts:
//   cover   the front's face (its stretch of the run, pavement to fascia top) left open by its own triangles (> 2 cm)
//   leaves  a body corner past its own pand's footprint along the wall, or a room corner outside the footprint (> 2 cm)
//   overlap two fronts on one wall line sharing a stretch (> 2 cm)
//
//   npx tsx scripts/storefronts/front-fit-audit.ts [--pins] [--tiles=8414/5384,...] [--near=lat,lng[,lat,lng...]] [--rooms] [--json=out.json]
// Fronts on pands a shown model covers (models/covers.json) are counted apart: the game draws the model there.
// --near limits to the z14 tiles of the given points and lists the fronts within 40 m of each, for the named notes.
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.js';
import { frontProbe, type FrontProbeRec } from '../../src/canalRecall/threeBuildingMesh.js';
import { COVER_TOL_M, frontCover, frontLeaves, frontOverlaps, jogsInCuts, wallShown, type ShownTri } from '../../src/canalRecall/frontFit.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const dir = path.join(EXTRACT, 'building-tiles/14');
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const tileOf = (lat: number, lng: number) => {
  const n = 2 ** 14, x = Math.floor((lng + 180) / 360 * n), r = lat * Math.PI / 180;
  return `${x}/${Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)}`;
};
const near = arg('near')?.split(',').map(Number);
const points: Array<[number, number]> = [];
if (near) for (let i = 0; i + 1 < near.length; i += 2) points.push([near[i], near[i + 1]]);
const all = fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`));
// Named regressions (--pins, `npm run test:front-fit-pins`): the reported shops (feedback triage 2026-12-17) and the
// audit's own worst cases, each must pass every check below on every front it draws, or the run fails.
// `max` ratchets a residual the fit does not yet close (m, widest wall shown / open / past the pand): it may not grow.
const PINS: Array<{ pand: string; tile: string; why: string; max?: { wallM?: number; openM?: number; leaveM?: number } }> = [
  { pand: '0363100012140258', tile: '8414/5383', why: 'e8e48f37 Dirk: a brick pier through the glass, the front past its pand', max: { wallM: 0.56 } },
  { pand: '0363100012094086', tile: '8413/5385', why: '68b4fcc9 Apotheek: bare wall at the span join between the two halves' },
  { pand: '0363100012089651', tile: '8413/5385', why: '68b4fcc9 Apotheek, the other half of the span' },
  { pand: '0363100012164682', tile: '8414/5382', why: '1e1c8389 Wasserette: front past its pand' },
  { pand: '0363100012165293', tile: '8414/5384', why: '12562a0a Tailor: front proud of its set-back wall, over its neighbour' },
  { pand: '0363100012153778', tile: '8413/5385', why: 'e0ecf6b0 Club 204: front proud of its set-back wall, over its neighbour' },
  { pand: '0363100012180160', tile: '8414/5384', why: '863e7d0a: front past its pand' },
  { pand: '0363100012165322', tile: '8413/5384', why: 'audit: a step (jog) inside the glass, the door over two pieces', max: { wallM: 0.09, openM: 0.09, leaveM: 0.23 } },
  { pand: '0363100012158391', tile: '8413/5384', why: 'audit: two fronts stacked on one wall; the door over two pieces', max: { wallM: 0.11, openM: 0.11 } },
];
const pinsRun = process.argv.includes('--pins');
const pinned = new Set(PINS.map(p => `NL.IMBAG.Pand.${p.pand}`));
const tiles = pinsRun ? [...new Set(PINS.map(p => p.tile))].filter(t => !arg('tiles') || arg('tiles')!.split(',').includes(t)) : arg('tiles')?.split(',') ?? (points.length ? [...new Set(points.map(([a, b]) => tileOf(a, b)))].filter(t => all.includes(t)) : all);

type Rec = FrontProbeRec & { tile: string };
const recs: Rec[] = [];
let tile = '', mode = 'walls';
const roomsPass = process.argv.includes('--rooms');
const roomRecs: Rec[] = [];
// The rooms chunk's fronts carry only their rooms: kept apart, for the leave check.
frontProbe.sink = r => { if (!pinsRun || mode === 'walls' || pinned.has(r.id)) (mode === 'walls' ? recs : roomRecs).push({ ...r, mode, tile }); };
// Pands a shown model covers (models/covers.json): the game hides their mesher building, so their fronts are the model's.
const covers = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/canal-drive/models/covers.json'), 'utf8')).models as Record<string, { p?: string[] }>;
const coverOf = new Map<string, string>();
for (const [m, v] of Object.entries(covers)) for (const p of v.p ?? []) if (!coverOf.has(`NL.IMBAG.Pand.${p}`) || m.startsWith('chunk-face')) coverOf.set(`NL.IMBAG.Pand.${p}`, m);
const rings = new Map<string, Array<Array<[number, number]>>>();
// What the rider sees on each front's face (frontFit.ts wallShown), from the walls chunk the tile built.
const shown = new Map<Rec, ReturnType<typeof wallShown>>();
const vkey = (x: number, y: number, z: number) => `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
function shownOf(chunk: ReturnType<typeof buildFeatureChunk>, tileRecs: Rec[]): void {
  const want = new Set(tileRecs.map(r => r.id)), byId = new Map<string, Array<{ start: number; count: number }>>();
  for (const r of chunk.ranges) { const id = r.id.split(':')[0]; if (want.has(id)) (byId.get(id) ?? byId.set(id, []).get(id)!).push(r); }
  const owner = new Int32Array(chunk.vertexCount ?? chunk.positions.length / 3).fill(-1), ids = [...byId.keys()];
  ids.forEach((id, k) => { for (const r of byId.get(id)!) owner.fill(k, r.start, r.start + r.count); });
  const trisOf = new Map<string, Array<{ p: [number, number, number][]; dark: boolean }>>();
  const P = chunk.positions, T = chunk.tints, I = chunk.indices;
  for (let t = 0; t < I.length; t += 3) {
    const k = owner[I[t]];
    if (k < 0) continue;
    const p = [I[t], I[t + 1], I[t + 2]].map(v => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]] as [number, number, number]);
    const v = I[t], dark = T[v * 4] < 40 && T[v * 4 + 1] < 40 && T[v * 4 + 2] < 40;
    (trisOf.get(ids[k]) ?? trisOf.set(ids[k], []).get(ids[k])!).push({ p, dark });
  }
  for (const id of ids) {
    const mine = tileRecs.filter(r => r.id === id), keys = new Set<string>();
    for (const r of mine) for (const t of r.tris) for (const q of t.p) keys.add(vkey(Math.fround(q[0]), Math.fround(q[1]), Math.fround(q[2])));
    const fk = (q: [number, number, number]) => keys.has(vkey(q[0], q[1], q[2]));
    const tris: ShownTri[] = (trisOf.get(id) ?? []).map(t => ({ p: t.p, kind: t.p.every(fk) ? 'front' : t.dark ? 'dark' : 'wall' }));
    for (const r of mine) shown.set(r, wallShown(r, tris));
  }
}
const chain = gameChain();
let n = 0;
const t0 = Date.now();
for (const t of tiles) {
  tile = t;
  const rows = await loadTile(t, chain);
  const features = rows.map(r => r.styled) as Feature[];
  if (!features.length) continue;
  for (const f of features) {
    if (!f.properties.retailFront && !f.properties.shopTemplate && !f.properties.shopKind) { /* rings kept lazily below */ }
    const g = f.geometry, polys = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
    rings.set(String(f.properties.id), polys.flat().map((r: number[][]) => r.map(([lng, lat]) => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY] as [number, number])));
  }
  // The walls chunk (a room bay's pane closes its cut, as the rider sees it until the rooms chunk arrives), then with
  // --rooms the rooms chunk (each room bay's room behind its cut: what the near tier shows).
  mode = 'walls';
  const from = recs.length;
  const chunk = buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  shownOf(chunk, recs.slice(from));
  // --pins keeps the triangles of the pinned pands only (the overlap check needs no triangles): five tiles fit in memory.
  if (pinsRun) for (let i = from; i < recs.length; i++) if (!pinned.has(recs[i].id)) recs[i].tris = [];
  if (roomsPass) { mode = 'rooms'; buildFeatureChunk(features, 'photo', 'rooms', shellStreets(ROOT, features), shellProfiles(ROOT), features); }
  if (++n % 20 === 0) console.error(`${n}/${tiles.length} tiles, ${recs.length} fronts, ${Math.round((Date.now() - t0) / 1000)} s`);
}
const ll = (x: number, y: number) => [+(ORIGIN.lat + y / KY).toFixed(6), +(ORIGIN.lng + x / KX).toFixed(6)];
// A pand built in two tiles' context draws its front twice: keep one per (id, path, stretch).
const seen = new Set<string>(), fronts = recs.filter(r => { const k = `${r.id}|${r.path}|${r.e.x0.toFixed(2)},${r.e.y0.toFixed(2)}|${r.s0.toFixed(2)}`; if (seen.has(k)) return false; seen.add(k); return true; });
// Rooms chunk fronts (--rooms): how far a room leaves its pand, per pand.
const roomOut = new Map<string, { m: number; at: [number, number] | null }>();
for (const r of roomRecs) {
  const lv = frontLeaves(r, rings.get(r.id) ?? []), was = roomOut.get(r.id);
  if (!was || lv.roomM > was.m) roomOut.set(r.id, { m: lv.roomM, at: lv.at });
}
const rows = fronts.map((r, i) => {
  // A span member's board runs on past a joined end into the next member's: not leaving.
  const own = r.joins ? { ...r, tris: r.tris.filter(t => t.p.every(q => { const a = (q[0] - r.e.x0) * r.e.ux + (q[1] - r.e.y0) * r.e.uy; return !(r.joins![0] && a < 0.02) && !(r.joins![1] && a > r.L - 0.02); })) } : r;
  const c = frontCover(r), lv = frontLeaves(own, rings.get(r.id) ?? []), room = roomOut.get(r.id);
  const mid = [r.e.x0 + r.e.ux * (r.s0 + r.s1) / 2, r.e.y0 + r.e.uy * (r.s0 + r.s1) / 2];
  const roomM = Math.max(lv.roomM, room?.m ?? 0), at = room && room.m > lv.bodyM && room.at ? room.at : lv.at;
  const w = shown.get(r);
  // Class b: flat interiors, textured panes on the glass plane (goods tiles, parallax rooms, painted interiors): those a
  // room replaces near the rider ('pane') and those nothing replaces.
  let flatPane = 0, flatKept = 0;
  for (const t of r.tris) {
    if (t.layer === undefined) continue;
    const o = t.p.map(q => (q[0] - r.e.x0) * r.e.nx + (q[1] - r.e.y0) * r.e.ny);
    if (o.some(x => x < 0.003 || x > 0.02)) continue;
    if (t.tag === 'pane') flatPane++; else flatKept++;
  }
  return { key: `${r.id}#${i}`, id: r.id, path: r.path, tile: r.tile, model: coverOf.get(r.id) ?? null, ll: ll(mid[0], mid[1]), widthM: +(r.s1 - r.s0).toFixed(2),
    wallM2: w ? +w.wallM2.toFixed(3) : null, wallWidestM: w ? +w.widestM.toFixed(3) : null, wallAt: w?.at ? +w.at[0].toFixed(2) : null, wallZ: w?.at ? +(w.at[1] - r.z0).toFixed(2) : null, holeM2: w ? +w.holeM2.toFixed(3) : null, template: r.template ?? null, roomBays: r.rooms ?? 0, flatPane, flatKept, jogs: jogsInCuts(r.parts, r.cuts).map(x => +x.toFixed(2)).slice(r.jogsCut ?? 0),
    openM2: +c.openM2.toFixed(3), openWidestM: +c.widestM.toFixed(3), openAt: c.at ? +c.at[0].toFixed(2) : null, openZ: c.at ? +(c.at[1] - r.z0).toFixed(2) : null,
    leaveBodyM: +lv.bodyM.toFixed(3), leaveRoomM: +roomM.toFixed(3), leaveAt: at ? ll(at[0], at[1]) : null };
});
const visible = new Set(rows.filter(r => !r.model).map(r => r.key));
const overlaps = frontOverlaps(fronts.map((r, i) => ({ key: rows[i].key, f: r }))).map(o => ({ ...o, overlapM: +o.overlapM.toFixed(3), at: ll(o.at[0], o.at[1]), shown: visible.has(o.a) && visible.has(o.b) }));
const isWall = (r: typeof rows[number]) => (r.wallWidestM ?? 0) > COVER_TOL_M && (r.wallM2 ?? 0) > 0.004 || r.jogs.length > 0;
const isOpen = (r: typeof rows[number]) => r.openWidestM > COVER_TOL_M && r.openM2 > 0.004, isLeave = (r: typeof rows[number]) => r.leaveBodyM > COVER_TOL_M || r.leaveRoomM > COVER_TOL_M;
const live = rows.filter(r => !r.model), wallIn = live.filter(isWall), cover = live.filter(isOpen), leaves = live.filter(isLeave);
const pands = (xs: Array<{ id: string }>) => new Set(xs.map(x => x.id)).size;
const summary = {
  tiles: n, rooms: roomsPass, fronts: rows.length, pands: pands(rows), underModel: { fronts: rows.length - live.length, pands: pands(rows.filter(r => r.model)), cover: rows.filter(r => r.model && isOpen(r)).length, leaves: rows.filter(r => r.model && isLeave(r)).length },
  shown: { fronts: live.length, pands: pands(live) },
  flat: { frontsWithKept: live.filter(r => r.flatKept).length, keptTris: live.reduce((a, r) => a + r.flatKept, 0), frontsWithPane: live.filter(r => r.flatPane).length, paneTris: live.reduce((a, r) => a + r.flatPane, 0),
    keptByTemplate: Object.fromEntries(Object.entries(live.filter(r => r.flatKept).reduce((m, r) => { const k = `${r.path}:${r.template}`; m[k] = (m[k] ?? 0) + 1; return m; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]).slice(0, 40)),
    keptNoRoomBays: live.filter(r => r.flatKept && !r.roomBays).length, keptWithRoomBays: live.filter(r => r.flatKept && r.roomBays).length },
  jogInGlass: { fronts: live.filter(r => r.jogs.length).length, jogs: live.reduce((a, r) => a + r.jogs.length, 0) },
  wallShown: { fronts: wallIn.length, pands: pands(wallIn), m2: +wallIn.reduce((a, r) => a + (r.wallM2 ?? 0), 0).toFixed(1), byPath: Object.fromEntries(['template', 'groundFloor'].map(p => [p, wallIn.filter(r => r.path === p).length])) },
  cover: { fronts: cover.length, pands: pands(cover), openM2: +cover.reduce((a, r) => a + r.openM2, 0).toFixed(1), byPath: Object.fromEntries(['template', 'groundFloor'].map(p => [p, cover.filter(r => r.path === p).length])) },
  leaves: { fronts: leaves.length, pands: pands(leaves), over10cm: leaves.filter(r => Math.max(r.leaveBodyM, r.leaveRoomM) > 0.1).length, over50cm: leaves.filter(r => Math.max(r.leaveBodyM, r.leaveRoomM) > 0.5).length, body: leaves.filter(r => r.leaveBodyM > COVER_TOL_M).length, room: leaves.filter(r => r.leaveRoomM > COVER_TOL_M).length },
  overlap: { pairs: overlaps.filter(o => o.shown).length, samePand: overlaps.filter(o => o.shown && o.a.split('#')[0] === o.b.split('#')[0]).length, underModel: overlaps.filter(o => !o.shown).length },
  env: Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(FRONT_|SHOP|ROOM|STOREFRONT)/.test(k))),
};
console.log(JSON.stringify(summary, null, 1));
if (points.length) for (const [la, lo] of points) {
  const d = (r: { ll: number[] }) => Math.hypot((r.ll[0] - la) * KY, (r.ll[1] - lo) * KX);
  const close = rows.filter(r => d(r) < 40).sort((p, q) => d(p) - d(q));
  console.log(`\n@ ${la},${lo}`);
  for (const r of close) console.log(`  ${Math.round(d(r))} m ${r.id.replace('NL.IMBAG.Pand.', '')} ${r.path}${r.model ? ` [model ${r.model}]` : ''} w=${r.widthM} wall=${r.wallM2}m2/${r.wallWidestM}m@${r.wallAt},${r.wallZ}${r.jogs.length ? ` jogs@${r.jogs}` : ''} open=${r.openM2}m2/${r.openWidestM}m@${r.openAt},${r.openZ} leave=${r.leaveBodyM}/${r.leaveRoomM} ${overlaps.filter(o => o.a === r.key || o.b === r.key).map(o => `overlap ${o.overlapM}`).join(' ')}`);
}
if (pinsRun) {
  // A pin fails on wall showing, an open cut, a front or room > 10 cm past its pand, or an overlap on its wall (past its `max`).
  let bad = 0;
  for (const p of PINS.filter(q => tiles.includes(q.tile))) {
    const id = `NL.IMBAG.Pand.${p.pand}`, mine = rows.filter(r => r.id === id);
    const why = [
      !mine.length && 'no front drawn',
      ...mine.filter(r => r.model).map(r => `under model ${r.model}`),
      ...mine.filter(r => isWall(r) && (r.jogs.length || (r.wallWidestM ?? 0) > (p.max?.wallM ?? 0))).map(r => `wall ${r.wallWidestM} m wide${r.jogs.length ? `, jogs ${r.jogs.join('/')}` : ''}`),
      ...mine.filter(r => isOpen(r) && r.openWidestM > (p.max?.openM ?? 0)).map(r => `open ${r.openWidestM} m at ${r.openAt}`),
      ...mine.filter(r => Math.max(r.leaveBodyM, r.leaveRoomM) > (p.max?.leaveM ?? 0.1)).map(r => `leaves ${Math.max(r.leaveBodyM, r.leaveRoomM)} m`),
      ...overlaps.filter(o => o.shown && (o.a.startsWith(`${id}#`) || o.b.startsWith(`${id}#`))).map(o => `overlap ${o.overlapM} m`),
    ].filter(Boolean);
    console.error(`${why.length ? 'FAIL' : 'ok  '} ${p.pand} (${mine.length} fronts) ${p.why}${why.length ? `: ${why.join('; ')}` : ''}`);
    if (why.length) bad++;
  }
  if (bad) process.exitCode = 1;
}
const json = arg('json');
if (json) fs.writeFileSync(json, JSON.stringify({ summary, wallShown: wallIn, cover, leaves, overlaps }, null, 1));
