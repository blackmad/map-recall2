/**
 * Centrum generic census (lane centrum-generic-20261211): which Centrum pands the generic path draws as a "slab".
 * Pure: the script (scripts/centrum-generic/census.ts) reads the tiles and cells and hands the records in.
 */
import type { GenPand } from '../buurtGenerator/rows.ts';

/** The ten Centrum wijken (CBS wijk codes as coverage-v1 buurten.json carries them). */
export const CENTRUM_WIJKEN = {
  AA: 'Haarlemmerbuurt', AB: 'Jordaan', AC: 'Grachtengordel-West', AD: 'Burgwallen-Nieuwe Zijde', AE: 'Burgwallen-Oude Zijde',
  AF: 'Nieuwmarkt/Lastage', AG: 'Grachtengordel-Zuid', AH: 'De Weteringschans', AJ: 'Weesperbuurt/Plantage', AK: 'Oostelijke Eilanden/Kadijken',
} as const;
export type CentrumWijk = keyof typeof CENTRUM_WIJKEN;
export const isCentrumBuurt = (code: string): boolean => code.length === 4 && code.slice(0, 2) in CENTRUM_WIJKEN;

/** Drawn crowns that put a gable on the front (roofMesh GABLE_SHAPES less the straight cornice). */
export const GABLE_FRONTS: ReadonlySet<string> = new Set(['step', 'neck', 'bell', 'spout', 'plain', 'clock', 'raisedNeck']);
/** Drawn tops within this of each other read as one line (the generic mesher's tone and bay jitter do not break it). */
export const SLAB_STEP_M = 1.0;
/** A gable-period house: built before this year. */
export const GABLE_PERIOD_TO = 1850;
/** A front this narrow (m) is one house, not a block. */
export const NARROW_FRONT_M = 8.5;
/** 3DBAG crown over the eaves (m) that says a gable or a pitched roof end stands on the front. */
export const CROWN_RISE_M = 2;

export interface CensusPand {
  id: string; buurt: string; tier: string; year: number | null; eavesM: number | null; ridgeM: number | null;
  frontM: number | null; street: string | null; row: string | null; k: number | null;
  drawn: { gable: string | null; roof: string | null; style: string | null; facade: string | null; topM: number | null; eavesM: number | null };
  staged: string | null; look: string | null;
}

const generic = (p: CensusPand) => p.tier === 'generic' || p.tier === 'house-spec';

export function isGableless(p: CensusPand): boolean {
  if (!generic(p) || p.year === null || p.year >= GABLE_PERIOD_TO) return false;
  if (p.frontM === null || p.frontM >= NARROW_FRONT_M) return false;
  if (p.eavesM === null || p.ridgeM === null || p.ridgeM - p.eavesM < CROWN_RISE_M) return false;
  return !GABLE_FRONTS.has(p.drawn.gable ?? '');
}

/** Ids of generic members in a run of 3+ consecutive row members drawn alike (one style, no gable front, one top line). */
export function slabRuns(list: readonly CensusPand[]): Set<string> {
  const out = new Set<string>();
  const byRow = new Map<string, CensusPand[]>();
  for (const p of list) if (p.row !== null && p.k !== null) (byRow.get(p.row) ?? byRow.set(p.row, []).get(p.row)!).push(p);
  for (const members of byRow.values()) {
    members.sort((a, b) => a.k! - b.k!);
    let run: CensusPand[] = [];
    const flush = () => { if (run.length >= 3) for (const m of run) out.add(m.id); run = []; };
    for (const m of members) {
      const alike = generic(m) && !GABLE_FRONTS.has(m.drawn.gable ?? '') && m.drawn.topM !== null;
      if (!alike) { flush(); continue; }
      const prev = run[run.length - 1];
      if (prev && (prev.k! + 1 !== m.k || prev.drawn.style !== m.drawn.style || Math.abs(prev.drawn.topM! - m.drawn.topM!) > SLAB_STEP_M)) flush();
      run.push(m);
    }
    flush();
  }
  return out;
}

type BuurtFeature = { properties: { code: string; name: string }; geometry: { type: string; coordinates: any } };
type TileFeature = { properties: Record<string, unknown>; geometry: { type: string; coordinates: any } };

function inside(rings: number[][][], x: number, y: number): boolean {
  let hit = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** The Centrum's BAG pands (GenPand) and their buurt, from coverage-v1 buurten and the z14 base tiles. */
export function centrumPands(fc: { features: BuurtFeature[] }, tile: (x: number, y: number) => TileFeature[]): { pands: GenPand[]; buurtOf: Map<string, string>; buurtName: Map<string, string> } {
  const polys = fc.features.filter(f => isCentrumBuurt(f.properties.code)).map(f => {
    const rings: number[][][] = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flat();
    const xs = rings.flat().map(c => c[0]), ys = rings.flat().map(c => c[1]);
    return { code: f.properties.code, name: f.properties.name, rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
  const box = [Math.min(...polys.map(p => p.box[0])), Math.min(...polys.map(p => p.box[1])), Math.max(...polys.map(p => p.box[2])), Math.max(...polys.map(p => p.box[3]))];
  const tx = (lng: number) => Math.floor((lng + 180) / 360 * 2 ** 14), ty = (lat: number) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** 14); };
  const pands = new Map<string, GenPand>(), buurtOf = new Map<string, string>();
  const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null;
  for (let x = tx(box[0]); x <= tx(box[2]); x++) for (let y = ty(box[3]); y <= ty(box[1]); y++) for (const f of tile(x, y)) {
    const p = f.properties, id = String(p.id ?? '');
    if (!/Pand\.\d{16}$|^\d{16}$/.test(id) || pands.has(id)) continue;
    const ring: number[][] = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
    const cx = ring.reduce((t, c) => t + c[0], 0) / ring.length, cy = ring.reduce((t, c) => t + c[1], 0) / ring.length;
    const hit = polys.find(q => cx >= q.box[0] && cx <= q.box[2] && cy >= q.box[1] && cy <= q.box[3] && inside(q.rings, cx, cy));
    if (!hit) continue;
    pands.set(id, { id, ring: ring.map(c => [c[0], c[1]] as const), year: num(p.year), eavesM: num(p.eaves), ridgeM: num(p.ridge), heightM: num(p.height), roofCode: num(p.roof) });
    buurtOf.set(id, hit.code);
  }
  return { pands: [...pands.values()].sort((a, b) => a.id < b.id ? -1 : 1), buurtOf, buurtName: new Map(polys.map(p => [p.code, p.name])) };
}
