// G5: which face of each houseboat lies against the quay, read off the own ground the game
// draws (houseboatQuay.ts readBerth): the water with its bridge openings and berths opened
// (ownGround/moorings.ts), the relief for the quay top, the OSM piers (jetties) and the
// other boats' outlines. Writes the per-boat records to the staging extract and prints
// coverage; `--publish` merges them into houseboats.json as `quay` (the integrator's step).
//   npx tsx scripts/houseboat-kinds/quays.ts [--only=id,id] [--publish]
//     -> public/data/extracts/amsterdam/staging/houseboat-quays.json
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal, fromLocal, WATER_Z, GAME_ORIGIN } from '../../src/canalRecall/ownGround/groundStore.ts';
import { PIER_FREEBOARD_M } from '../../src/canalRecall/ownGround/piers.ts';
import { houseboatFrame, type Houseboat } from '../../src/canalRecall/houseboats.ts';
import { readBerth, berthRecord, quayPlan, DEFAULT_QUAY_TOP_M, type HouseboatQuay, type QuayProbe, type BerthReading } from '../../src/canalRecall/houseboatQuay.ts';

const ROOT = 'public/data/extracts/amsterdam';
const STAGE = join(ROOT, 'staging/houseboat-quays.json');

const readExtract = async (path: string) => {
  const file = join(ROOT, path);
  if (!existsSync(file)) throw new Error(`${path}: missing`);
  const bytes = readFileSync(file);
  return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes);
};

type Ring = [number, number][];
const inRing = (r: Ring, x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/** A probe over a store whose water, relief and piers around the boats are resident. */
export function groundProbe(store: GroundStore, boats: readonly { id: string; ring: Ring; box: [number, number, number, number] }[], waterZ: number): QuayProbe {
  const G = 50, grid = new Map<string, typeof boats[number][]>();
  for (const b of boats) for (let gx = Math.floor(b.box[0] / G); gx <= Math.floor(b.box[2] / G); gx++) for (let gy = Math.floor(b.box[1] / G); gy <= Math.floor(b.box[3] / G); gy++) {
    const k = `${gx},${gy}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(b);
  }
  const top = (x: number, y: number) => {
    // The quay top: the highest relief within a metre (the DTM edge pixel can sit on the wall).
    let z = -Infinity;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = store.surface.ground(x + dx, y + dy); if (g === g && g > z) z = g; }
    return z === -Infinity ? DEFAULT_QUAY_TOP_M : Math.max(0.2, Math.min(4, z - waterZ));
  };
  return (x, y) => {
    for (const b of grid.get(`${Math.floor(x / G)},${Math.floor(y / G)}`) ?? []) if (x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3] && inRing(b.ring, x, y)) return { kind: 'boat', id: b.id };
    const wet = store.wetAt(x, y);
    if (wet !== false) {
      for (const p of store.piersNear([x, y, x, y], 0, [store.cellAt(x, y)])) if (inRing(p.ring, x, y)) return { kind: 'pier', top: p.floating ? PIER_FREEBOARD_M.floating : p.jetty ? PIER_FREEBOARD_M.jetty : PIER_FREEBOARD_M.fixed };
      return { kind: 'water' };
    }
    return { kind: 'land', top: top(x, y) };
  };
}

/** Read every boat (or `only`) with the own ground; returns records and readings by id. */
export async function readQuays(all: readonly Houseboat[], only?: ReadonlySet<string>) {
  const store = new GroundStore(readExtract, {});
  await store.init();
  const scene = all.map(b => {
    const ring = b.ring.map(([lng, lat]) => toLocal(lng, lat) as [number, number]);
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    return { id: b.id, ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as [number, number, number, number], boat: b };
  });
  const live = scene.filter(s => !s.boat.stale);
  const byCell = new Map<string, typeof scene>();
  for (const s of scene) {
    if (only && !only.has(s.id)) continue;
    const k = store.cellAt((s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2);
    (byCell.get(k) ?? byCell.set(k, []).get(k)!).push(s);
  }
  const records = new Map<string, HouseboatQuay>(), readings = new Map<string, BerthReading>();
  let n = 0;
  for (const [key, list] of [...byCell].sort()) {
    for (const k of [key, ...GroundStore.neighbours(key)]) await store.waterCell(k);
    const r = store.cellRect(key);
    await store.ensureRelief([r[0] - 20, r[1] - 20, r[2] + 20, r[3] + 20]);
    for (const s of list) {
      const frame = houseboatFrame(s.boat, GAME_ORIGIN);
      if (!frame || s.boat.stale) continue;
      const wz = store.waterZ(frame.cx, frame.cy);
      const probe = groundProbe(store, live.filter(o => o.id !== s.id && o.box[2] > s.box[0] - 12 && o.box[0] < s.box[2] + 12 && o.box[3] > s.box[1] - 12 && o.box[1] < s.box[3] + 12), Number.isFinite(wz) ? wz : WATER_Z);
      const reading = readBerth(frame, probe, s.id);
      readings.set(s.id, reading);
      records.set(s.id, berthRecord(frame, reading, (x, y) => fromLocal(x, y) as [number, number]));
    }
    n += list.length;
    if (!only) process.stderr.write(`\r${n} boats read`);
  }
  if (!only) process.stderr.write('\n');
  store.forgetCells(new Set());
  return { records, readings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const onlyArg = process.argv.find(a => a.startsWith('--only='))?.slice(7);
  const only = onlyArg ? new Set(onlyArg.split(',')) : undefined;
  const extract = JSON.parse(readFileSync(join(ROOT, 'houseboats.json'), 'utf8')) as { boats: Houseboat[] };
  const t0 = Date.now();
  const { records } = await readQuays(extract.boats, only);
  const count: Record<string, number> = {};
  let gangway = 0, pier = 0, farGap = 0;
  const gaps: number[] = [], tops: number[] = [];
  for (const b of extract.boats) {
    const q = records.get(b.id);
    if (!q) { if (!only) count[b.stale ? 'stale' : 'noFrame'] = (count[b.stale ? 'stale' : 'noFrame'] ?? 0) + 1; continue; }
    count[q.berth] = (count[q.berth] ?? 0) + 1;
    const f = houseboatFrame(b, GAME_ORIGIN), plan = f && quayPlan(f, q, GAME_ORIGIN);
    if (plan && (plan.berth === 'alongside' || plan.berth === 'endOn')) {
      gaps.push(plan.gap); tops.push(plan.top);
      if (plan.gangway) gangway++; else farGap++;
      if (plan.pier) pier++;
    }
    if (only) console.log(b.id, JSON.stringify(q), plan ? `gap ${plan.gap.toFixed(2)} top ${plan.top.toFixed(2)} ${plan.axis}${plan.sign > 0 ? '+' : '-'} gangway ${plan.gangway}` : '');
  }
  const pct = (xs: number[], p: number) => xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(p * (xs.length - 1))].toFixed(2) : '-';
  console.log(JSON.stringify({ boats: extract.boats.length, ...count, gangway, gapOver4: farGap, pier, gap: { p10: pct(gaps, 0.1), p50: pct(gaps, 0.5), p90: pct(gaps, 0.9) }, top: { p10: pct(tops, 0.1), p50: pct(tops, 0.5), p90: pct(tops, 0.9) }, seconds: Math.round((Date.now() - t0) / 1000) }));
  if (!only) {
    mkdirSync(join(ROOT, 'staging'), { recursive: true });
    writeFileSync(STAGE, JSON.stringify({ version: 1, source: 'scripts/houseboat-kinds/quays.ts over the own ground (elevation-v1 water with berths opened, ground-height-v1, piers-v1)', quays: Object.fromEntries([...records].sort()) }));
    console.log(`staged ${STAGE}`);
    if (process.argv.includes('--publish')) {
      for (const b of extract.boats) { const q = records.get(b.id); if (q && q.berth !== 'open' && q.berth !== 'onLand') (b as Houseboat & { quay?: HouseboatQuay }).quay = q; }
      writeFileSync(join(ROOT, 'houseboats.json'), JSON.stringify(extract));
      console.log('published quay records into houseboats.json');
    }
  }
}
