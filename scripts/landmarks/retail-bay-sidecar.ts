/**
 * The retail-bays sidecar of a hand-built block (live retail plan 2026-12-17): the bays a builder cut with
 * hand-block-kit `retailBay()` (takeRetailBays), carried from the model's native frame onto the map through the catalogue
 * entry's surveyed placement, each attributed to its BAG pand by point-in-footprint on `<id>-footprints.json`, written as
 * `scripts/landmarks/<id>-retail-bays.json` (RetailBaySidecar, gathered by scripts/retail-bays/build.ts).
 *
 * Native frame: x east, z south, metres from the surveyed anchor (the GLB as exported). The placement is the one
 * signaturePlacement.ts `surveyedPlacement` and nodeFrame/models.ts `modelMatrix` give a surveyed model: mesh +X on bearing
 * 90 + northOffsetDegrees, x negated when mirrored, or a horizontal basis; no recentring. facingOffsetDegrees only sets the
 * facade bearing label of a surveyed model, never the mesh, so it does not move a bay.
 */
import fs from 'node:fs';
import path from 'node:path';
import type {CutRetailBay, P2} from './hand-block-kit';
import {nativeToEastNorth, type SurveyedSpec} from './native-east-north';
export {nativeToEastNorth, type SurveyedSpec} from './native-east-north';
import {mapSignSlots, type LngLat, type RetailBaySidecar} from '../../src/canalRecall/retailBays/types';

/** frame.ts's metres per degree (the live layer's inverse), so a bay read back by `bayEdge` lands where it was cut. */
const M_PER_DEG_LAT = 110_540;
const mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);



export function nativeToLngLat(spec: SurveyedSpec, p: P2): LngLat {
  const [e, n] = nativeToEastNorth(spec, p), [lng, lat] = spec.surveyed!.anchor;
  return [+(lng + e / mPerDegLng(lat)).toFixed(8), +(lat + n / M_PER_DEG_LAT).toFixed(8)];
}

export function pointInRing(p: P2, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const segDist = (p: P2, a: number[], b: number[]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-12;
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
  return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dz * k);
};

/** A model's `<id>-footprints.json`: several panden carry `nativeRings`; a single-pand model may carry only `nativeRing`, or
 *  (a landmark footprint, kinkerstraat-89) `rings`: its one pand's outer ring and any courtyard holes, in the native frame. */
export type Footprints = {bagId?: string; extraBagIds?: string[]; nativeRings?: number[][][]; nativeRing?: number[][]; rings?: number[][][]; attributes?: Record<string, unknown>;
  /** A bespoke footprint (raadhuisstraat-galerij): its pand ids and each pand's native ring by id. */
  pands?: string[]; pandNative?: Record<string, number[][]>;
  /** A `*-prepare.ts` footprint (kalvertoren): its one pand and that pand's native ring. */
  pand?: string; ring?: number[][]};

/** The footprint rings in pand order (`nativeRings`, else the single pand's `nativeRing`, else the outer of its `rings`). */
export const footprintRings = (fp: Footprints): number[][][] =>
  fp.pandNative && fp.pands ? fp.pands.map(id => fp.pandNative![id] ?? []) :
  fp.pand && fp.ring ? [fp.ring] :
  fp.nativeRings ?? (fp.nativeRing ? [fp.nativeRing] : !fp.extraBagIds?.length && fp.rings?.length ? [fp.rings[0]] : []);

/** The pand ids in `nativeRings` order: [bagId, ...extraBagIds] (checked against the attributes' order when present); a
 *  bespoke footprint's `pands`. */
export function pandOrder(fp: Footprints): string[] {
  if (fp.pandNative && fp.pands) return fp.pands;
  if (fp.pand && fp.ring) return [fp.pand];
  if (!fp.bagId) throw new Error('footprints: no bagId (and no pands/pandNative)');
  const ids = [fp.bagId, ...(fp.extraBagIds ?? [])];
  const rings = footprintRings(fp);
  if (ids.length !== rings.length) throw new Error(`footprints: ${ids.length} pand ids for ${rings.length} rings`);
  const keys = fp.attributes ? Object.keys(fp.attributes) : null;
  if (keys && keys.length === ids.length && keys.some((k, i) => k !== ids[i])) throw new Error('footprints: attributes order differs from [bagId, ...extraBagIds]');
  return ids;
}

/**
 * The pand a bay belongs to: the footprint holding a point 0.5 m behind the bay's middle (and, failing that, behind its
 * quarter points); else the ring nearest that point, with `near` set to its distance.
 */
export function pandOfBay(fp: Footprints, bay: Pick<CutRetailBay, 'a' | 'b' | 'n'>): {pandId: string; near?: number} {
  const ids = pandOrder(fp), rings = footprintRings(fp);
  const behind = (f: number): P2 => [bay.a[0] + (bay.b[0] - bay.a[0]) * f - bay.n[0] * 0.5, bay.a[1] + (bay.b[1] - bay.a[1]) * f - bay.n[1] * 0.5];
  for (const f of [0.5, 0.25, 0.75]) {
    const p = behind(f), i = rings.findIndex(r => pointInRing(p, r));
    if (i >= 0) return {pandId: ids[i]};
  }
  const p = behind(0.5);
  let best = Infinity, bi = 0;
  rings.forEach((r, i) => r.forEach((q, k) => { const d = segDist(p, q, r[(k + 1) % r.length]); if (d < best) { best = d; bi = i; } }));
  return {pandId: ids[bi], near: +best.toFixed(2)};
}

/**
 * True when a -> b runs viewer's left to right facing the wall from the street: the bay's outward normal, carried to
 * (east, north), is the right-hand normal of a -> b (frame.ts `bayEdge`: nx, ny = dy, -dx over len).
 */
export function leftToRight(a: [number, number], b: [number, number], n: [number, number]): boolean {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9;
  return (dy / L) * n[0] + (-dx / L) * n[1] > 0.99;
}

/**
 * Joins the parts of one bay that a wall piece's end split (hand-block-kit cuts a `retailBay` across the end, part by part):
 * parts of one pand and one front (in sort order, not necessarily adjacent in it) whose ends meet within 15 cm (3DBAG pieces can leave 11 cm between them) and whose normals agree within 3 degrees become
 * one bay from the first part's `a` to the last part's `b`, at the shallowest part's depth. A part under `SLIVER_M` long
 * that meets its neighbour so joins it whatever pand it falls in, taking the longer side's pand: a bay whose end crosses a
 * party wall by a few centimetres is not a second bay (Kinkerstraat 265-313: an 8 cm part behind 285-291).
 */
export const SLIVER_M = 0.5;
export function joinBayParts(bays: (CutRetailBay & {pandId: string})[]): (CutRetailBay & {pandId: string})[] {
  const out: (CutRetailBay & {pandId: string})[] = [];
  const len = (p: {a: P2; b: P2}) => Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
  const meets = (prev: CutRetailBay & {pandId: string}, bay: CutRetailBay & {pandId: string}) =>
    (prev.pandId === bay.pandId || Math.min(len(prev), len(bay)) < SLIVER_M) && prev.front === bay.front && prev.y0 === bay.y0 && prev.y1 === bay.y1
      && Math.hypot(prev.b[0] - bay.a[0], prev.b[1] - bay.a[1]) < 0.15 && prev.n[0] * bay.n[0] + prev.n[1] * bay.n[1] > Math.cos(3 * Math.PI / 180);
  for (const bay of bays) {
    // the part it continues is usually the last one; a builder whose houses share one front tag, each in its own s
    // (kromme-waal-9-38), interleaves other houses' parts between them, so look back over every part kept so far
    const j = out.findLastIndex(prev => meets(prev, bay));
    if (j >= 0) {
      const prev = out[j];
      const pandId = len(bay) > len(prev) ? bay.pandId : prev.pandId;
      out[j] = {...prev, pandId, b: bay.b, s: [prev.s[0], bay.s[1]], depthM: Math.min(prev.depthM, bay.depthM), askedDepthM: Math.min(prev.askedDepthM, bay.askedDepthM)};
    } else out.push(bay);
  }
  return out;
}

/** A sign slot may name the colour its letters stand on by the model's colour key (a kit knows the board's key, not its hex):
 * that key becomes the hex here, so the live letters take the contrasting colour. A slot with a hex, or none, is left as it is. */
function behindByKey<S extends Record<string, unknown>>(signs: S, hexOf: (c: string) => string | undefined): S {
  const out: Record<string, unknown> = {...signs};
  for (const [k, v] of Object.entries(signs)) {
    const b = (v as {behindHex?: unknown} | undefined)?.behindHex;
    if (typeof b !== 'string' || b.startsWith('#')) continue;
    const hex = hexOf(b);
    const {behindHex: _, ...rest} = v as Record<string, unknown>;
    out[k] = hex && /^#[0-9a-f]{6}$/i.test(hex) ? {...rest, behindHex: hex.toLowerCase()} : rest;
  }
  return out as S;
}

export function retailBaySidecar(spec: SurveyedSpec, fp: Footprints, bays: CutRetailBay[], hexOf: (c: string) => string | undefined):
  {sidecar: RetailBaySidecar; notes: string[]} {
  const notes: string[] = [];
  // cut order is wall-piece order: put each front's parts left to right (zoned walls' bays first, in cut order)
  const order = bays.map((bay, i) => ({bay, i})).sort((p, q) => (p.bay.front === null ? 0 : 1) - (q.bay.front === null ? 0 : 1)
    || (p.bay.front ?? '').localeCompare(q.bay.front ?? '') || (p.bay.front === null ? p.i - q.i : p.bay.s[0] - q.bay.s[0]));
  const attributed = order.map(({bay}) => { const {tenantPand, ...rest} = bay, {pandId, near} = tenantPand ? {pandId: tenantPand, near: undefined} : pandOfBay(fp, bay); return {...rest, pandId, near}; });
  const parts = joinBayParts(attributed);
  if (parts.length < bays.length) notes.push(`${bays.length} cut parts joined into ${parts.length} bays (shopfronts split by a wall piece's end)`);
  // a part under SLIVER_M that meets no neighbour (a 3DBAG jog between wall pieces) is no shopfront: its void stays lined
  // and empty, and the sidecar does not declare it
  const joined = parts.filter(p => Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) >= SLIVER_M);
  if (joined.length < parts.length) notes.push(`${parts.length - joined.length} part(s) under ${SLIVER_M} m not declared (a wall jog's sliver)`);
  const out: RetailBaySidecar['bays'] = joined.map((bay, i) => {
    const A = nativeToEastNorth(spec, bay.a), B = nativeToEastNorth(spec, bay.b), O = nativeToEastNorth(spec, [0, 0]);
    const N = nativeToEastNorth(spec, bay.n);
    const n: [number, number] = [N[0] - O[0], N[1] - O[1]];
    if (!leftToRight(A, B, n)) throw new Error(`${spec.id}: bay ${i} (${bay.front ?? 'zone'} s ${bay.s.map(v => v.toFixed(2)).join('..')}) does not run viewer's left to right`);
    const {pandId, near} = bay;
    if (near !== undefined) notes.push(`bay ${i}: no footprint behind it; nearest pand ${pandId} at ${near} m`);
    if (bay.depthM < bay.askedDepthM - 1e-6) notes.push(`bay ${i} (${pandId}): depth clamped ${bay.askedDepthM} -> ${bay.depthM} m inside the shell`);
    const paint = bay.paint ?? hexOf(bay.wallCol as string);
    return {
      pandId, a: nativeToLngLat(spec, bay.a), b: nativeToLngLat(spec, bay.b),
      y0: +bay.y0.toFixed(3), y1: +bay.y1.toFixed(3), depthM: bay.depthM,
      ...(paint && /^#[0-9a-f]{6}$/i.test(paint) ? {paint: paint.toLowerCase()} : {}),
      ...(bay.storeys ? {storeys: bay.storeys} : {}),
      ...(bay.canopySoffitM !== undefined ? {canopySoffitM: bay.canopySoffitM} : {}),
      ...(bay.signs ? {signs: behindByKey(mapSignSlots(bay.signs, y => +y.toFixed(3)), hexOf)} : {}),
      ...(bay.setbackM ? {setbackM: bay.setbackM} : {}),
      ...(bay.pavementM ? {pavementM: bay.pavementM} : {}),
      ...(bay.glass ? {glass: bay.glass} : {}),
      ...(bay.door === false ? {door: bay.door} : {}),
    };
  });
  return {sidecar: {schema: 'retail-bays-sidecar-v1', model: spec.id, bays: out}, notes};
}

/** Writes `scripts/landmarks/<id>-retail-bays.json` beside the builder (the build's call after a model registered bays). */
export function writeRetailBaySidecar(root: string, spec: SurveyedSpec, bays: CutRetailBay[], hexOf: (c: string) => string | undefined): string {
  const fp = JSON.parse(fs.readFileSync(path.join(root, `scripts/landmarks/${spec.id}-footprints.json`), 'utf8')) as Footprints;
  const {sidecar, notes} = retailBaySidecar(spec, fp, bays, hexOf);
  const file = path.join(root, `scripts/landmarks/${spec.id}-retail-bays.json`);
  fs.writeFileSync(file, JSON.stringify(sidecar, null, 1) + '\n');
  console.log(`${spec.id}: ${bays.length} retail bays -> ${path.relative(root, file)}${notes.length ? `\n  ${notes.join('\n  ')}` : ''}`);
  return file;
}
