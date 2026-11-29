/**
 * Lean face pipeline calibration, pure scoring: how close a candidate's designs come to the lane-authored answer key.
 * Field agreement compares the resolved street fronts plot by plot on the fields a viewer reads (storeys, axes, crown,
 * cornice, windows, balconies, dormers, door, basement, heads, bands, roof covering, wall material). The cheapest model
 * per stage is the first (cheapest-first order) whose score is within the tolerance of the reference model's.
 */
import type {CanalHouseIntent} from '../../buildingRecipe/intent.ts';

export const FIELD_KEYS = ['storeys', 'upperBays', 'gable', 'cornice', 'windows', 'basement', 'door', 'balconies', 'dormers', 'bayWindows', 'windowHead', 'bands', 'roofMaterial', 'wallMaterial'] as const;
export type FieldKey = typeof FIELD_KEYS[number];

export function readFields(h: CanalHouseIntent): Record<FieldKey, string> {
  const f = h.fronts[0] as unknown as Record<string, any>;
  const bays = Array.isArray(f.bays) ? f.bays : Array(f.storeys).fill(f.bays);
  const upper = bays.slice(f.storeys > 1 ? 1 : 0);
  return {
    storeys: String(f.storeys), upperBays: String(upper.length ? Math.max(...upper) : bays[0]), gable: String(f.gable ?? 'flat'), cornice: String(f.cornice ?? 'none'),
    windows: String(f.windows ?? 'default'), basement: String(f.basement ?? 'none'), door: f.doorBay === null || f.doorBay === undefined ? 'none' : 'yes',
    balconies: f.balconies?.storeys?.length || f.balconyRun ? 'yes' : 'no', dormers: f.dormers ? 'yes' : 'no', bayWindows: f.bayWindows ? 'yes' : 'no',
    windowHead: String(f.windowHead?.kind ?? 'flat'), bands: String(f.bands ?? 'none'), roofMaterial: String(h.roof?.material ?? '?'), wallMaterial: String(h.palette?.wallMaterial ?? 'brick'),
  };
}

/** Per-field agreement over plots (same order, same pands). */
export function fieldAgreement(candidate: CanalHouseIntent[], key: CanalHouseIntent[]): {overall: number; byField: Record<FieldKey, number>; misses: string[]} {
  const byField = Object.fromEntries(FIELD_KEYS.map(k => [k, 0])) as Record<FieldKey, number>, misses: string[] = [];
  let n = 0;
  for (const k of key) {
    const c = candidate.find(x => x.pandId === k.pandId);
    if (!c) continue;
    n++;
    const a = readFields(c), b = readFields(k);
    for (const f of FIELD_KEYS) { if (a[f] === b[f]) byField[f]++; else misses.push(`${k.pandId.slice(-6)} ${f}: ${a[f]} vs ${b[f]}`); }
  }
  for (const f of FIELD_KEYS) byField[f] = n ? +(byField[f] / n).toFixed(3) : 0;
  const overall = +(Object.values(byField).reduce((s, v) => s + v, 0) / FIELD_KEYS.length).toFixed(3);
  return {overall, byField, misses};
}

/** Opening agreement of two compiled faces: per plot, same number of upper window storeys and the same median columns. */
export function openingAgreement(candidate: number[][], key: number[][]): {rows: number; cols: number} {
  const med = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  let r = 0, c = 0;
  key.forEach((k, i) => { const x = candidate[i] ?? []; if (x.length === k.length) r++; if (med(x) === med(k)) c++; });
  return {rows: key.length ? +(r / key.length).toFixed(3) : 0, cols: key.length ? +(c / key.length).toFixed(3) : 0};
}

/** IoU of two binary masks (non-background pixels of two orthographic renders of the same frame). */
export function maskIoU(a: Uint8Array, b: Uint8Array): number {
  let i = 0, u = 0;
  for (let k = 0; k < a.length; k++) { const p = a[k] > 0, q = b[k] > 0; if (p && q) i++; if (p || q) u++; }
  return u ? +(i / u).toFixed(3) : 1;
}

/**
 * The cheapest candidate (in the given cheapest-first order) within `tol` of the reference's score. The reference is a
 * model, or 'best' (the best observed score): on 2026-11-29 Opus was not the best on any model stage, so "within
 * tolerance of Opus" would have picked a model below the best one for no saving.
 */
export function cheapestWithin(scores: {model: string; score: number}[], reference: string | 'best', tol: number): string | null {
  const ok = scores.filter(s => Number.isFinite(s.score));
  const ref = reference === 'best' ? ok.reduce<{model: string; score: number} | null>((b, s) => !b || s.score > b.score ? s : b, null) : ok.find(s => s.model === reference);
  if (!ref) return null;
  return ok.find(s => s.score >= ref.score - tol)?.model ?? ref.model;
}
