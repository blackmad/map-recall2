// Shared loaders for the levels tooling (levels-audit.ts, levels-heights.ts; lane levels-step1-20261218): the ring's
// ways (own-ground-osm-v1 highways and the staged rail-levels-v1), the BGT surfaces (wegdeel at every hoogteligging from
// the 2026-10-16 archive and the staged overbruggingsdeel), the ground-height-v1 relief and the cached AHN DSM. Local
// data only: no fetches (the DSM where a crossing lane happened to cache it; NaN elsewhere).
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync, inflateSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, maybeGunzip, toLocal, fromLocal } from '../../../src/canalRecall/ownGround/groundStore.ts';
import { lngLatToRd } from '../../../src/canalRecall/facade/rdNew.ts';
import { readGeoTiff, type Raster } from '../../../src/canalRecall/ownGround/geotiff.ts';
import { alongFrom, inRing, osmLevel, SurfaceIndex, wayClass, type BgtSurface, type LevelWay, type Sign, type Vec2 } from '../../../src/canalRecall/ownGround/levels/levels.ts';
import type { RawRoadsCell } from '../fetch-bgt-roads.ts';
import type { LevelsBgtCell } from '../build-levels-bgt.ts';
import type { RailLevelsCell } from '../build-rail-levels.ts';
import { a10Ring, ringCells } from './ringCells.ts';

export const ROOT = 'public/data/extracts/amsterdam';
const STAGING = 'artifacts/own-ground/staging';
const WEGDEEL_DIR = process.env.LEVELS_WEGDEEL_DIR ?? '/Users/blackmad/Code/map-recall2-source-data/datasets/bgt-roads-20261016/cells';
/** The AHN GeoTIFFs the crossing lanes cached, indexed (path, coverage, RD bbox) by the lane-0 level passes. */
const AHN_INDEX = process.env.LEVELS_AHN_INDEX ?? '/Users/blackmad/Code/lane0-levels-passes-20261218/ahnindex.json';
const gz = <T>(file: string): T | null => existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file)).toString()) as T : null;
export const L = (p: readonly [number, number]): Vec2 => toLocal(p[0], p[1]);
export const r1 = (v: number) => Math.round(v * 10) / 10;

export interface W extends LevelWay { name?: string }

export interface RingData { cells: string[]; ring: Vec2[]; keep: (p: Vec2) => boolean; ways: Map<number, W>; surfaces: BgtSurface[]; decks: number; index: SurfaceIndex; signsAt: (p: Vec2) => ReadonlySet<Sign> }

export function loadRing(): RingData {
  const cells = ringCells();
  const ring = a10Ring().map(L);
  const keep = (p: Vec2) => inRing(p, ring);
  // ---- ways
  const ways = new Map<number, W>();
  for (const key of cells) {
    const c = gz<{ ways: { id: number; tags: Record<string, string>; g: [number, number][] }[] }>(join(ROOT, 'own-ground-osm-v1/cells', `${key}.json.gz`));
    for (const w of c?.ways ?? []) if (!ways.has(w.id) && wayClass(w.tags)) ways.set(w.id, { id: w.id, tags: w.tags, points: w.g.map(L), name: w.tags.name });
  }
  let railCells = 0;
  for (const key of cells) {
    const c = gz<RailLevelsCell>(join(STAGING, 'rail-levels-v1/cells', `${key}.json.gz`));
    if (c) railCells++;
    for (const w of c?.ways ?? []) if (!ways.has(w.id)) ways.set(w.id, { id: w.id, tags: w.tags, points: w.g.map(L), name: w.tags.name });
  }
  if (!railCells) throw new Error('no staged rail-levels-v1: run npx tsx scripts/own-ground/build-rail-levels.ts first');
  // ---- BGT surfaces
  const surfaces: BgtSurface[] = [], seen = new Set<string>();
  let decks = 0;
  for (const key of cells) {
    for (const f of gz<RawRoadsCell>(join(WEGDEEL_DIR, `${key}.json.gz`))?.features ?? []) {
      if (f.eind || (f.status && f.status !== 'bestaand')) continue;
      for (const [i, g] of f.g.entries()) { const id = `${f.id}#${i}`; if (seen.has(id)) continue; seen.add(id); surfaces.push({ id, h: f.h, deck: false, kind: f.functie, rings: g.map(r => r.map(L)) }); }
    }
    for (const p of gz<LevelsBgtCell>(join(STAGING, 'levels-bgt-v1/cells', `${key}.json.gz`))?.decks ?? []) {
      const id = `ob:${p.id}#${p.r[0][0].join(',')}`; if (seen.has(id)) continue; seen.add(id);
      surfaces.push({ id, h: p.h, deck: true, kind: p.f.split('/')[0], rings: p.r.map(r => r.map(L)) }); decks++;
    }
  }
  if (!decks) throw new Error('no staged levels-bgt-v1 decks: run fetch-bgt-roads.ts --collection overbruggingsdeel --ring and build-levels-bgt.ts first');
  const index = new SurfaceIndex(surfaces);
  const signsAt = (p: Vec2) => index.signsAt(p);
  return { cells, ring, keep, ways, surfaces, decks, index, signsAt };
}

/** The ground-height-v1 relief (NAP metres) in the game frame; `ensure` loads the tiles around a point first. */
export async function reliefNAP(): Promise<{ ensure: (c: Vec2, r?: number) => Promise<void>; nap: (p: Vec2) => number; store: GroundStore }> {
  const store = new GroundStore(async path => maybeGunzip(new Uint8Array(readFileSync(join(ROOT, path)))));
  await store.init();
  return {
    store,
    ensure: (c, r = 400) => store.ensureRelief([c[0] - r, c[1] - r, c[0] + r, c[1] + r]),
    nap: p => { const z = store.surface.relief(p[0], p[1]); return Number.isFinite(z) ? z + store.relief.sceneDatumNAP : NaN; },
  };
}

/** The cached AHN DSM (NAP metres) at a game-frame point; NaN where nothing is cached (no fetch). */
export function dsmReader(): (p: Vec2) => number {
  if (!existsSync(AHN_INDEX)) return () => NaN;
  const ents = (JSON.parse(readFileSync(AHN_INDEX, 'utf8')) as { path: string; cov: string; bbox: number[] }[]).filter(e => e.cov === 'dsm_05m' && existsSync(e.path))
    .sort((a, b) => (a.bbox[2] - a.bbox[0]) * (a.bbox[3] - a.bbox[1]) - (b.bbox[2] - b.bbox[0]) * (b.bbox[3] - b.bbox[1]));
  const grid = new Map<number, typeof ents>(), lru = new Map<string, Raster | null>();
  for (const e of ents) for (let x = Math.floor(e.bbox[0] / 100); x <= Math.floor(e.bbox[2] / 100); x++) for (let y = Math.floor(e.bbox[1] / 100); y <= Math.floor(e.bbox[3] / 100); y++) { const k = x * 100003 + y; (grid.get(k) ?? grid.set(k, []).get(k)!).push(e); }
  const raster = (f: string): Raster | null => {
    if (lru.has(f)) return lru.get(f)!;
    let r: Raster | null = null;
    try { r = readGeoTiff(readFileSync(f), b => inflateSync(b)); } catch { r = null; }
    lru.set(f, r); if (lru.size > 60) lru.delete(lru.keys().next().value!);
    return r;
  };
  return p => {
    const [lng, lat] = fromLocal(p[0], p[1]), { x, y } = lngLatToRd([lng, lat]);
    for (const e of grid.get(Math.floor(x / 100) * 100003 + Math.floor(y / 100)) ?? []) {
      if (x < e.bbox[0] || x > e.bbox[2] || y < e.bbox[1] || y > e.bbox[3]) continue;
      const r = raster(e.path); if (!r) continue;
      const i = Math.floor((x - r.originX) / r.pixelX), j = Math.floor((r.originY - y) / Math.abs(r.pixelY));
      if (i < 0 || j < 0 || i >= r.width || j >= r.height) continue;
      const v = r.data[j * r.width + i]; if (v === v && Math.abs(v) < 1000) return v;
    }
    return NaN;
  };
}

export function tagBrief(t: Record<string, string>): string {
  return ['highway', 'railway', 'bridge', 'bridge:structure', 'tunnel', 'layer', 'covered', 'location'].filter(k => t[k]).map(k => `${k}=${t[k]}`).join(' ');
}

/** The contiguous run (metres) through `at` along a line where the BGT signs pass `test`, or null when `at` fails. */
export function raisedRun(points: readonly Vec2[], at: Vec2, signsAt: (p: Vec2) => ReadonlySet<Sign>, test: (s: ReadonlySet<Sign>) => boolean): number | null {
  let run = 0;
  for (const side of [-1, 1]) for (let d = 1; d <= 150; d += 1) {
    const p = alongFrom(points, at, side * d);
    if (!p || !test(signsAt(p))) break;
    run++;
  }
  return run ? run : null;
}

export const spread = (ps: Vec2[]) => ps.length < 2 ? 0 : Math.max(...ps.flatMap(a => ps.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))));
export const lengthOf = (ps: readonly Vec2[]) => ps.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0);

export const segDist = (p: Vec2, a: Vec2, b: Vec2) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]); };

/** The way joined end to end with ways of the same class (and level, `sameLevel`: a bridge chain split at piers), up to 600 m. */
export function bridgeChain(w: W, all: readonly W[], sameLevel: boolean): Vec2[] {
  const key = (p: Vec2) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const lv = osmLevel(w.tags).level, cls = wayClass(w.tags);
  const ends = new Map<string, W[]>();
  for (const o of all) { if (o.id === w.id || wayClass(o.tags) !== cls || (sameLevel && osmLevel(o.tags).level !== lv)) continue; for (const p of [o.points[0], o.points[o.points.length - 1]]) (ends.get(key(p)) ?? ends.set(key(p), []).get(key(p))!).push(o); }
  let line = [...w.points];
  const used = new Set([w.id]);
  for (let grow = true; grow && lengthOf(line) < 600;) {
    grow = false;
    for (const atEnd of [true, false]) {
      const p = atEnd ? line[line.length - 1] : line[0];
      const next = (ends.get(key(p)) ?? []).find(o => !used.has(o.id));
      if (!next) continue;
      used.add(next.id); grow = true;
      let pts = [...next.points];
      const startsHere = key(pts[0]) === key(p);
      if (atEnd) { if (!startsHere) pts = pts.reverse(); line = [...line, ...pts.slice(1)]; }
      else { if (startsHere) pts = pts.reverse(); line = [...pts.slice(0, -1), ...line]; }
    }
  }
  return line;
}

/** Stations every metre along a line with their distance along it. */
export function walk(line: readonly Vec2[]): { p: Vec2; s: number }[] {
  const out: { p: Vec2; s: number }[] = [];
  let s0 = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ p: [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], s: s0 + l * k / n });
    s0 += l;
  }
  return out;
}

/** The distance along `line` of the station nearest `p`. */
export const sAlong = (st: { p: Vec2; s: number }[], p: Vec2) => st.reduce((b, q) => (Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < Math.hypot(b.p[0] - p[0], b.p[1] - p[1]) ? q : b)).s;

/** A band `w` either side of a polyline (offset left out, right back), as a polygon-clipping ring. */
export function band(pts: readonly Vec2[], w: number): Vec2[] {
  const left: Vec2[] = [], right: Vec2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  return [...left, ...right.reverse(), left[0]];
}
