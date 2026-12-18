// heights.streetsUnder (2026-12-17): every ground surface under a deck at its own level, one entry per BGT ground
// polygon at hoogteligging 0 that the deck covers. Used by auto.ts (bulk viaduct records) and
// streets-under.ts (the register's other records).
//
// Level: the AHN DTM median of the polygon's own 1 m grid points OUTSIDE the deck shadow (the deck rings grown
// SHADOW_M) and within NEAR_M of the deck. Under a deck AHN has no ground points and interpolates or leaves a hole, so
// nothing under the shadow is read. A polygon that lies wholly under the deck (BGT often splits the street at the
// deck's edge) is read in a MARGIN_M strip round it instead, still outside the shadow: the street continuing past the
// deck edge. The source string says which.
//
// Approaches: a polygon whose level is within APPROACH_M of the deck top is the embankment the deck ends on (the ring
// overhangs it, or a cycle path or footway climbs to the deck), not a street under it. It is dropped and reported.
// Slopes: a terrain polygon (begroeid/onbegroeid terreindeel) whose samples spread more than SLOPE_M (10th to 90th
// percentile) is a bank, a cutting's side or an embankment's foot: no one level, so it is left to the relief and reported.
import polygonClipping, { type MultiPolygon, type Polygon } from 'polygon-clipping';
import { bgt, type AhnSampler, type BgtFeature, type LngLat } from './sources.ts';

type P = [number, number];
export const GROUND_COLLECTIONS = ['wegdeel', 'ondersteunendwegdeel', 'begroeidterreindeel', 'onbegroeidterreindeel'] as const;
export const SHADOW_M = 1, NEAR_M = 15, MARGIN_M = 3, MIN_SAMPLES = 6, MIN_AREA_M2 = 5, SIMPLIFY_M = 0.25, APPROACH_M = 1.5, SLOPE_M = 0.6;

export interface StreetUnder { ring: LngLat[]; nap: number; source: string }
export interface StreetsUnderResult { entries: StreetUnder[]; dropped: { id: string; why: string }[]; polys: { entry: StreetUnder; parts: P[][][] }[] }

/** The BGT ground polygons at hoogteligging 0 in a lng/lat bbox (four collections, cached like every BGT request). */
export async function groundAt(bb: readonly number[]): Promise<BgtFeature[]> {
  const out: BgtFeature[] = [];
  for (const c of GROUND_COLLECTIONS) out.push(...(await bgt(c, bb, { relatieve_hoogteligging: '0' })).filter(f => Number(f.props.relatieve_hoogteligging ?? 0) === 0 && f.coords[0]?.length >= 3));
  return out;
}

const inRing = (r: P[], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const inPoly = (p: P[][], x: number, y: number) => inRing(p[0], x, y) && !p.slice(1).some(h => inRing(h, x, y));
const segD = (x: number, y: number, a: P, b: P) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
const ringD = (r: P[], x: number, y: number) => { let d = Infinity; for (let i = 0; i < r.length; i++) d = Math.min(d, segD(x, y, r[i], r[(i + 1) % r.length])); return d; };
const area = (r: P[]) => { let a = 0; for (let i = 0; i < r.length; i++) { const [x0, y0] = r[i], [x1, y1] = r[(i + 1) % r.length]; a += x0 * y1 - x1 * y0; } return Math.abs(a / 2); };
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
/** Douglas-Peucker on a closed ring (the first point kept), at most `tol` metres off. */
function simplify(r: P[], tol: number): P[] {
  if (r.length <= 4) return r;
  const keep = new Uint8Array(r.length); keep[0] = keep[r.length - 1] = 1;
  const stack: [number, number][] = [[0, r.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!; let worst = -1, wd = tol;
    for (let i = a + 1; i < b; i++) { const d = segD(r[i][0], r[i][1], r[a], r[b]); if (d > wd) { wd = d; worst = i; } }
    if (worst >= 0) { keep[worst] = 1; stack.push([a, worst], [worst, b]); }
  }
  const out = r.filter((_, i) => keep[i]);
  return out.length >= 3 ? out : r;
}
const close = (r: P[]): P[] => (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1]) ? [...r, r[0]] : r);

/** A BGT feature's polygons in local metres: a Polygon is [outer, ...holes]; a MultiPolygon's coords are its parts' outer rings. */
export function featurePolys(f: BgtFeature, toLocal: (lng: number, lat: number) => P): P[][][] {
  const rings = f.coords.map(r => r.map(p => toLocal(p[0], p[1])));
  return f.type === 'MultiPolygon' ? rings.map(r => [r]) : [rings];
}

/**
 * streetsUnder for one deck piece. `decks` the deck rings and `ground` the candidate polygons, both in local metres;
 * `dtm` AHN DTM at a lng/lat; `deckTop` NAP. Entries sorted by area under the deck, largest first.
 */
export function streetsUnder(decks: P[][], ground: { id: string; collection: string; polys: P[][][] }[], dtm: (p: LngLat) => number, deckTop: number, fromLocal: (x: number, y: number) => LngLat): StreetsUnderResult {
  const entries: StreetUnder[] = [], dropped: StreetsUnderResult['dropped'] = [], polys: StreetsUnderResult['polys'] = [];
  let shadow: MultiPolygon;
  try { shadow = polygonClipping.union(...(decks.map(d => [close(d)]) as [Polygon, ...Polygon[]])); } catch { shadow = decks.map(d => [close(d)]); }
  const sb = decks.flat().reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  const inShadow = (x: number, y: number) => decks.some(d => inRing(d, x, y));
  const shadowD = (x: number, y: number) => Math.min(...decks.map(d => ringD(d, x, y)));
  for (const g of ground) for (const poly of g.polys) {
    const gb = poly[0].reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
    if (gb[2] < sb[0] || gb[0] > sb[2] || gb[3] < sb[1] || gb[1] > sb[3]) continue;
    let inter: MultiPolygon;
    try { inter = polygonClipping.intersection([...poly.map(close)] as Polygon, shadow); } catch { continue; }
    const under = inter.filter(pt => area(pt[0]) >= MIN_AREA_M2).sort((a, b) => area(b[0]) - area(a[0]));
    if (!under.length) continue;
    // Grid points outside the shadow, within NEAR_M of it: the polygon's own, else a MARGIN_M strip round it.
    const x0 = Math.max(gb[0] - MARGIN_M, sb[0] - NEAR_M), x1 = Math.min(gb[2] + MARGIN_M, sb[2] + NEAR_M), y0 = Math.max(gb[1] - MARGIN_M, sb[1] - NEAR_M), y1 = Math.min(gb[3] + MARGIN_M, sb[3] + NEAR_M);
    const own: number[] = [], margin: number[] = [];
    if ((x1 - x0) * (y1 - y0) < 4e5) for (let x = Math.floor(x0) + 0.5; x < x1; x += 1) for (let y = Math.floor(y0) + 0.5; y < y1; y += 1) {
      if (inShadow(x, y)) continue;
      const sd = shadowD(x, y); if (sd < SHADOW_M || sd > NEAR_M) continue;
      const inside = inPoly(poly, x, y);
      if (!inside && (own.length >= MIN_SAMPLES || Math.min(...poly.map(r => ringD(r, x, y))) > MARGIN_M)) continue;
      const z = dtm(fromLocal(x, y)); if (!Number.isFinite(z)) continue;
      (inside ? own : margin).push(z);
    }
    const useOwn = own.length >= MIN_SAMPLES, samples = useOwn ? own : [...own, ...margin];
    if (samples.length < MIN_SAMPLES) { dropped.push({ id: g.id, why: `${g.collection}: ${samples.length} AHN DTM samples outside the deck shadow` }); continue; }
    const nap = +median(samples).toFixed(2);
    const sorted = [...samples].sort((a, b) => a - b), spread = sorted[Math.floor(sorted.length * 0.9)] - sorted[Math.floor(sorted.length * 0.1)];
    if (g.collection.endsWith('terreindeel') && spread > SLOPE_M) { dropped.push({ id: g.id, why: `${g.collection}: a slope (${spread.toFixed(2)} m between the 10th and 90th percentile), left to the relief` }); continue; }
    if (nap >= deckTop - APPROACH_M) { dropped.push({ id: g.id, why: `${g.collection} at ${nap}, within ${APPROACH_M} m of the deck top ${deckTop.toFixed(2)}: an approach, not under the deck` }); continue; }
    const entry: StreetUnder = {
      ring: simplify(under[0][0].slice(0, -1) as P[], SIMPLIFY_M).map(p => { const ll = fromLocal(p[0], p[1]); return [+ll[0].toFixed(7), +ll[1].toFixed(7)] as LngLat; }),
      nap,
      // Short (the runtime carries it): the BGT id, then how the level was read (`own`: the polygon's points; `strip`:
      // with a MARGIN_M strip round it), always outside the deck shadow, SHADOW_M-NEAR_M m from the deck.
      source: `BGT ${g.collection} ${g.id}; AHN DTM n=${samples.length} ${useOwn ? 'own' : 'strip'}`,
    };
    entries.push(entry); polys.push({ entry, parts: under.map(pt => pt.map(r => r.slice(0, -1) as P[])) });
  }
  const order = polys.map((p, i) => ({ i, a: area(p.parts[0][0]) })).sort((a, b) => b.a - a.a).map(o => o.i);
  return { entries: order.map(i => entries[i]), dropped, polys: order.map(i => polys[i]) };
}
