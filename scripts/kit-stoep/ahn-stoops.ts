/**
 * AHN raised-block measurement in front of door walls over the canal belt (lane canal-stoops round 2, 2026-12-12): the
 * free step of the stoop scaling plan (docs/house-line.md "Canal-belt stoops from evidence"). No panorama, no model.
 *
 * For every BAG pand whose centre lies in the Grachtengordel-West and -Zuid buurten (as census.ts), its door walls are
 * the walls of >= 2.5 m whose outward ray reaches a street unblocked, within STOOP_ROAD_SLACK_M (4 m) of the nearest
 * (threeBuildingMesh stoopFor's rule). In front of each, the AHN5 0.5 m DSM (2023, CC0; scripts/lib/ahnFootprint.ts,
 * tiles cached in .cache/ahn5) is sampled every 0.25 m along the wall, outwards in 0.25 m steps, against the pavement
 * (the median DTM BAND.refFromM..refToM out; the DTM has no ground cells under a stoop). The facade line of each sample
 * is the first step no higher than BAND.hi over the pavement (the footprint lies up to 2.5 m behind the DSM's facade,
 * eaves and lean; past BAND.maxFacadeM the sample is occluded). The sample is raised when at least BAND.minHits steps in
 * the BAND.depthM in front of that line stand BAND.lo..BAND.hi over the pavement (a landing at 0.7-1.5 m and its
 * railing). The wall's score is its longest raised run (one-sample gaps bridged); RUN_M or more says "raised block".
 * Parked bicycles, planters and a neighbour's flight read as raised blocks too: this ranks candidates for a read, it
 * does not state a stoop.
 *
 * Validation sets (labels; thresholds set before and not tuned on them. The facade-line search replaced a fixed
 * 0.75-1.25 m band after the profiles of Keizersgracht 409 and 640 showed the facade up to 2.5 m before the footprint): the panorama reads (scripts/kit-stoep/reads, yes and no), the five K-stoep
 * validation specs (scripts/kit-stoep/validation, all yes), and the published spec stoops in the belt (register
 * `stoep` and measured, all yes). Precision needs negatives: only the "no" reads are labelled negatives.
 *
 *   node --import tsx scripts/kit-stoep/ahn-stoops.ts [--json out.json] [--limit N]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession, coverOf } from '../house-preview/preview.ts';
import { asPolygons, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { shellStreetGrids } from '../world/shellBake.ts';
import { SegmentGrid, streetDistance } from '../../src/canalRecall/streetFronts.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import { ahn5Sampler } from '../lib/ahnFootprint.ts';

const argv = process.argv.slice(2), opt = (k: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : '');
const jsonOut = opt('--json'), limit = Number(opt('--limit') || Infinity);
const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const EXTRACT = 'public/data/extracts/amsterdam';
const BELT_WIJKEN = new Set(['Grachtengordel-West', 'Grachtengordel-Zuid']);

/** The measurement, fixed before looking at the labels. */
export const BAND = { stepM: 0.25, endM: 0.3, outStepM: 0.25, maxFacadeM: 3, depthM: 1.5, refFromM: 2, refToM: 4, lo: 0.45, hi: 2.2, minHits: 2 } as const;
export const RUN_M = 1.0;
const SLACK_M = 4, MIN_WALL_M = 2.5, REACH_M = 70;

type Ring = number[][];
const inside = ([x, y]: number[], ring: Ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };
const buurten = (JSON.parse(fs.readFileSync(`${EXTRACT}/coverage-v1/buurten.json`, 'utf8')).features as { properties: { code: string; wijk: string }; geometry: { type: string; coordinates: unknown } }[])
  .filter(b => BELT_WIJKEN.has(b.properties.wijk));
const polys = (g: { type: string; coordinates: unknown }) => (g.type === 'Polygon' ? [g.coordinates as Ring[]] : g.coordinates as Ring[][]);
const buurtAt = (p: number[]) => buurten.find(b => polys(b.geometry).some(poly => inside(p, poly[0])))?.properties.code;
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)}`; };
const tiles = new Set<string>();
for (const b of buurten) for (const poly of polys(b.geometry)) for (const [lng, lat] of poly[0]) tiles.add(tileOf(lng, lat));

// Labels.
const reads = new Map<string, boolean>();
for (const f of fs.readdirSync('scripts/kit-stoep/reads').filter(f => f.endsWith('.json')))
  for (const r of (JSON.parse(fs.readFileSync(path.join('scripts/kit-stoep/reads', f), 'utf8')).reads as { pandId: string; stoop: boolean }[])) reads.set(r.pandId, r.stoop);
const validation = new Set(fs.readdirSync('scripts/kit-stoep/validation').filter(f => f.endsWith('.json')).map(f => f.replace('.json', '')));

// Every footprint in the belt tiles (and their neighbours' walls block a ray), in ORIGIN metres.
const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110_540;
const local = ([lng, lat]: number[]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * ky];
const session = new PreviewSession('photo');
type Pand = { id: string; buurt: string; ring: Ring; spec: string | null; installed: boolean };
const pands: Pand[] = [], all: Ring[] = [], seen = new Set<string>();
for (const t of [...tiles].sort()) for (const r of await session.rows(t)) {
  const f = r.styled, p = f?.properties as Record<string, unknown> | undefined;
  const id = String(p?.id ?? '');
  if (!f?.geometry || seen.has(id)) continue;
  seen.add(id);
  const ring = asPolygons(f.geometry)[0]?.[0] as Ring | undefined;
  if (!ring?.length) continue;
  all.push(ring);
  if (!id.startsWith('NL.IMBAG.Pand.')) continue;
  const c = [ring.reduce((s, q) => s + q[0], 0) / ring.length, ring.reduce((s, q) => s + q[1], 0) / ring.length];
  const buurt = buurtAt(c);
  if (!buurt) continue;
  const hs = (r.raw.properties.houseSpec ?? p!.houseSpec) as { stoop?: unknown; src?: Record<string, string> } | undefined;
  const bare = id.slice('NL.IMBAG.Pand.'.length);
  pands.push({ id: bare, buurt, ring, spec: hs?.stoop && hs.src?.stoop !== 'vision-judge' ? hs.src?.stoop ?? '?' : null, installed: !!coverOf(bare) });
}
const wallSegs: number[] = [], owners: number[] = [];
all.forEach((ring, k) => { for (let i = 0; i + 1 < ring.length; i++) { const a = local(ring[i]), b = local(ring[i + 1]); wallSegs.push(a[0], a[1], b[0], b[1]); owners.push(k); } });
const wallGrid = new SegmentGrid(wallSegs, 25, owners);
const ownerOf = new Map(all.map((r, k) => [r, k]));
const streetGrids = shellStreetGrids(REPO_ROOT);

const signedArea = (r: number[][]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return a / 2; };
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

type Wall = { len: number; streetM: number; run: number; raisedM: number; occluded: number; facadeM: number; refNap: number; dhMax: number };
async function measure(p: Pand): Promise<Wall[]> {
  const ring = p.ring[0][0] === p.ring[p.ring.length - 1][0] && p.ring[0][1] === p.ring[p.ring.length - 1][1] ? p.ring.slice(0, -1) : p.ring;
  const L = ring.map(local), R = ring.map(q => { const r = lngLatToRd([q[0], q[1]]); return [r.x, r.y]; });
  // Outward normals: a counter-clockwise ring (positive area here) has its outside on the right of each edge.
  const sl = signedArea(L) > 0 ? 1 : -1, sr = signedArea(R) > 0 ? 1 : -1, owner = ownerOf.get(p.ring) ?? -1;
  const cands: { i: number; len: number; d: number }[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = L[i], b = L[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < MIN_WALL_M) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const wall = { x0: a[0], y0: a[1], x1: b[0], y1: b[1], nx: sl * uy, ny: -sl * ux };
    const d = Math.min(...streetGrids.map(g => streetDistance(wall, g, wallGrid, owner, REACH_M)));
    if (Number.isFinite(d)) cands.push({ i, len, d });
  }
  if (!cands.length) return [];
  const near = Math.min(...cands.map(c => c.d)), doors = cands.filter(c => c.d <= near + SLACK_M);
  const xs = R.map(q => q[0]), ys = R.map(q => q[1]), pad = 3;
  const bbox = [Math.floor(Math.min(...xs) - pad), Math.floor(Math.min(...ys) - pad), Math.ceil(Math.max(...xs) + pad), Math.ceil(Math.max(...ys) + pad)];
  const [dsm, dtm] = await Promise.all([ahn5Sampler('dsm', bbox), ahn5Sampler('dtm', bbox)]);
  return doors.map(({ i, d }) => {
    const a = R[i], b = R[(i + 1) % R.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = sr * uy, ny = -sr * ux;
    const at = (t: number, o: number) => [a[0] + ux * t + nx * o, a[1] + uy * t + ny * o];
    const ts: number[] = [];
    for (let t = BAND.endM; t <= len - BAND.endM + 1e-9; t += BAND.stepM) ts.push(t);
    // The pavement: the median DTM 2-4 m out (the DTM has no ground cells under a stoop or against the wall); else the
    // 20th percentile of the DSM there.
    const refPts = ts.flatMap(t => { const out: number[][] = []; for (let o = BAND.refFromM; o <= BAND.refToM + 1e-9; o += BAND.outStepM) out.push(at(t, o)); return out; });
    let ref = median(refPts.map(([x, y]) => dtm(x, y)));
    if (!Number.isFinite(ref)) { const v = refPts.map(([x, y]) => dsm(x, y)).filter(Number.isFinite).sort((p, q) => p - q); ref = v.length ? v[Math.floor(v.length * 0.2)] : NaN; }
    const steps = Math.round((BAND.maxFacadeM + BAND.depthM) / BAND.outStepM);
    const profile = (t: number) => Array.from({ length: steps + 1 }, (_, k) => { const [x, y] = at(t, k * BAND.outStepM); return dsm(x, y) - ref; });
    // AHN_PROFILE=<pand>: print the height over the pavement out from the footprint at every sample.
    if (process.env.AHN_PROFILE === p.id) for (const t of ts) console.error(`${t.toFixed(2).padStart(6)} ${profile(t).map(v => (Number.isFinite(v) ? v.toFixed(1) : '.').padStart(5)).join('')}`);
    let occluded = 0, dhMax = -Infinity;
    const faces: number[] = [];
    const raised = ts.map(t => {
      const dh = profile(t);
      // The facade line: the first sample out from the footprint no higher than BAND.hi (the BAG footprint lies up to
      // 2.5 m behind the DSM's facade, eaves and lean: Keizersgracht 409).
      const e = dh.findIndex(v => Number.isFinite(v) && v <= BAND.hi);
      if (e < 0 || e * BAND.outStepM > BAND.maxFacadeM) { occluded++; return false; }
      faces.push(e * BAND.outStepM);
      let hits = 0;
      for (let k = e; k < e + BAND.depthM / BAND.outStepM && k < dh.length; k++) {
        if (!Number.isFinite(dh[k]) || dh[k] > BAND.hi) continue;
        dhMax = Math.max(dhMax, dh[k]);
        if (dh[k] >= BAND.lo) hits++;
      }
      return hits >= BAND.minHits;
    });
    // Longest raised run, one-sample gaps bridged.
    let run = 0, best = 0, gap = 0;
    for (const r of raised) { if (r) { run += 1 + gap; gap = 0; best = Math.max(best, run); } else if (run && gap === 0) gap = 1; else { run = 0; gap = 0; } }
    return { len: +len.toFixed(2), streetM: +d.toFixed(1), run: +(best * BAND.stepM).toFixed(2), raisedM: +(raised.filter(Boolean).length * BAND.stepM).toFixed(2), occluded: +(occluded / (ts.length || 1)).toFixed(2), facadeM: +median(faces).toFixed(2), refNap: +ref.toFixed(2), dhMax: Number.isFinite(dhMax) ? +dhMax.toFixed(2) : NaN };
  });
}

const out: { pand: string; buurt: string; spec: string | null; read: boolean | null; validation: boolean; installed: boolean; run: number; raisedM: number; occluded: number; walls: Wall[] }[] = [];
let k = 0;
for (const p of pands.slice(0, limit)) {
  const walls = await measure(p);
  const best = walls.reduce<Wall | null>((m, w) => (!m || w.run > m.run ? w : m), null);
  out.push({ pand: p.id, buurt: p.buurt, spec: p.spec, read: reads.has(p.id) ? reads.get(p.id)! : null, validation: validation.has(p.id), installed: p.installed, run: best?.run ?? 0, raisedM: best?.raisedM ?? 0, occluded: best?.occluded ?? 1, walls });
  if (++k % 250 === 0) console.error(`  ${k}/${Math.min(pands.length, limit)}`);
}

const yes = (r: typeof out[number], runM = RUN_M) => r.run >= runM;
const recall = (set: typeof out, runM = RUN_M) => ({ n: set.length, found: set.filter(r => yes(r, runM)).length, recall: set.length ? +(set.filter(r => yes(r, runM)).length / set.length).toFixed(2) : null });
const confusion = (runM: number) => {
  const lab = out.filter(r => r.read !== null);
  const tp = lab.filter(r => r.read && yes(r, runM)).length, fp = lab.filter(r => !r.read && yes(r, runM)).length;
  const fn = lab.filter(r => r.read && !yes(r, runM)).length, tn = lab.filter(r => !r.read && !yes(r, runM)).length;
  return { runM, reads: { tp, fp, fn, tn, precision: tp + fp ? +(tp / (tp + fp)).toFixed(2) : null, recall: tp + fn ? +(tp / (tp + fn)).toFixed(2) : null },
    validation: recall(out.filter(r => r.validation), runM), register: recall(out.filter(r => r.spec === 'monument-text'), runM), specAny: recall(out.filter(r => r.spec), runM),
    beltPositive: out.filter(r => yes(r, runM)).length, beltPositiveUnstated: out.filter(r => yes(r, runM) && !r.spec && r.read === null).length };
};
const summary = {
  band: BAND, runM: RUN_M, pands: out.length, measured: out.filter(r => r.walls.length).length, noDoorWall: out.filter(r => !r.walls.length).length,
  atRun: confusion(RUN_M), sweep: [0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(confusion).map(c => ({ runM: c.runM, ...c.reads, validationRecall: c.validation.recall, registerRecall: c.register.recall, beltPositive: c.beltPositive })),
  labelled: out.filter(r => r.read !== null || r.validation).map(r => ({ pand: r.pand, read: r.read, validation: r.validation, spec: r.spec, run: r.run, raisedM: r.raisedM, occluded: r.occluded })),
};
console.log(JSON.stringify(summary, null, 1));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ summary, rows: out }, null, 1));
