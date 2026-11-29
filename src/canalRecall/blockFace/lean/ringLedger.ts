/**
 * Ring ledger (faces-and-smoothness plan, Phase 0, 2026-11-29): for every pand in the ring (the seven gebieden of
 * RIDE_PRIORITY_GEBIEDEN) the route the game draws it by, its block face if any, and, while it is still on the generic
 * mesher, why it is not on an authored face yet. Replaces coverage-v1 (2026-11-10, stale) for this purpose; the tier
 * precedence is coverage.ts's, which mirrors the runtime (signature-landmarks-source.js, ordinaryChunks.applyStreetChunks,
 * building-types instances, landmarkKits, the row-front and HouseSpec decorators of the generic mesher).
 *
 * Routes, highest precedence first (a pand two sources claim is counted once, under the first):
 *   landmark      a landmark-category catalogue/signature GLB, or a landmark kit on the extrusion
 *   bespoke       a hand-built ordinary GLB (manual ordinary blocks, the ordinary catalogue's hand-built models)
 *   chunk-lane    a block-face chunk a lane authored
 *   chunk-auto    a block-face chunk auto-place.ts installed (authoring.author `auto-place`, or a run in a parent's auto-place.json)
 *   recipe        a large-tier or per-house recipe GLB no chunk replaces
 *   kit-house     a building-type instance, or a house-rows record (row-front.json series) drawn by the generic mesher
 *   house-spec    generic mesher with a published HouseSpec stating a drawable field (coverage/described.ts)
 *   dice          generic mesher, nothing stated: the per-building hash
 *   minor         generic, shed/annex-sized (under 3.5 m or 20 m2, coverage.ts isMinor)
 *
 * Reasons (only for house-spec, dice and minor; the first that applies):
 *   minor, held-chunk (its chunk is in DEFAULT_HELD_CHUNKS), retail-conflict (a retail-template shopfront the census
 *   draws on a face directory with a strip record and no chunk: a chunk would remove it, held until David rules), auto-place-held (with its stage),
 *   strip-quality / batch-failed (the batch installer's first reason), placed-not-installed, authored-not-installed,
 *   face-not-run (a strip record, nothing run on it), no-strip-record (a face directory or a surveyed face without a
 *   strip), no-face (its buurt is surveyed, no face holds it), buurt-not-surveyed.
 *
 * Pure; scripts/block-face/lean/ledger.ts does the IO.
 */

export const ROUTES = ['landmark', 'bespoke', 'chunk-lane', 'chunk-auto', 'recipe', 'kit-house', 'house-spec', 'dice', 'minor'] as const;
export type Route = typeof ROUTES[number];
export const REASONS = ['minor', 'held-chunk', 'retail-conflict', 'auto-place-held', 'strip-quality', 'batch-failed', 'placed-not-installed', 'authored-not-installed',
  'face-not-run', 'no-strip-record', 'no-face', 'buurt-not-surveyed'] as const;
export type Reason = typeof REASONS[number];

/** coverage.ts TierId, plus whether the bespoke-tier claimant is a landmark. */
export type Tier = 'bespoke' | 'chunk' | 'largeRecipe' | 'houseRecipe' | 'ordinaryGlb' | 'buildingType' | 'landmarkKit' | 'generic';

export interface RouteInput {
  tier: Tier;
  /** The bespoke-tier model is landmark-category (countsAsLandmark). */
  landmarkModel?: boolean;
  /** For tier `chunk`: authored by auto-place. */
  chunkAuto?: boolean;
  /** A house-rows record draws it (row-front.json, series, eaves over 2 m). */
  houseRow?: boolean;
  /** A published HouseSpec states a field the generic mesher draws. */
  described?: boolean;
  minor?: boolean;
}

export function routeOf(i: RouteInput): Route {
  switch (i.tier) {
    case 'bespoke': return i.landmarkModel ? 'landmark' : 'bespoke';
    case 'chunk': return i.chunkAuto ? 'chunk-auto' : 'chunk-lane';
    case 'largeRecipe': case 'houseRecipe': return 'recipe';
    case 'ordinaryGlb': return 'bespoke';
    case 'buildingType': return 'kit-house';
    case 'landmarkKit': return 'landmark';
    default:
      if (i.houseRow) return 'kit-house';
      if (i.minor) return 'minor';
      return i.described ? 'house-spec' : 'dice';
  }
}
export const isGenericRoute = (r: Route): boolean => r === 'house-spec' || r === 'dice' || r === 'minor';

/** What the face pipeline knows about a pand that no chunk draws. */
export interface FaceState {
  minor?: boolean;
  heldChunk?: string;
  /** The census draws a retail template on it. */
  retailTemplate?: string;
  /** Its face directory (the parent face, not a run), if any. */
  face?: { id: string; hasStrip: boolean; authored: boolean; autoPlaced: boolean };
  /** auto-place.json's line for it. */
  autoPlace?: { status: 'placed' | 'held'; stage?: string; reason?: string };
  /** The batch installer's last verdict on its face. */
  batch?: { status: string; reasons: string[] };
  /** A face the buurt survey proposed for it (no directory). */
  proposedFace?: string;
  buurtSurveyed?: boolean;
}

export function reasonOf(s: FaceState): { reason: Reason; detail?: string } {
  if (s.minor) return { reason: 'minor' };
  if (s.heldChunk) return { reason: 'held-chunk', detail: s.heldChunk };
  if (s.retailTemplate && s.face?.hasStrip) return { reason: 'retail-conflict', detail: s.retailTemplate };
  if (s.autoPlace?.status === 'held') return { reason: 'auto-place-held', detail: [s.autoPlace.stage, s.autoPlace.reason].filter(Boolean).join(': ').slice(0, 200) };
  if (s.batch && s.batch.status === 'failed') {
    const first = s.batch.reasons[0] ?? '';
    return { reason: /^strip-quality/.test(first) ? 'strip-quality' : 'batch-failed', detail: first.slice(0, 200) };
  }
  if (s.autoPlace?.status === 'placed') return { reason: 'placed-not-installed' };
  if (s.face?.authored) return { reason: 'authored-not-installed' };
  if (s.face?.hasStrip) return { reason: 'face-not-run' };
  if (s.face || s.proposedFace) return { reason: 'no-strip-record' };
  if (s.buurtSurveyed) return { reason: 'no-face' };
  return { reason: 'buurt-not-surveyed' };
}

export interface LedgerRow {
  pand: string;
  buurt: string;
  gebied: string;
  route: Route;
  /** The chunk, model, kit or instance that draws it. */
  via?: string;
  face?: string;
  reason?: Reason;
  detail?: string;
  /** A retail template the census draws on it, or a shopfront baked into its chunk (kit retail inventory). */
  retail?: string;
}

const inc = (m: Record<string, number>, k: string, n = 1) => { m[k] = (m[k] ?? 0) + n; };
export interface LedgerSummary {
  pands: number; buurten: number;
  routes: Record<string, number>;
  reasons: Record<string, number>;
  /** Non-minor pands on the generic mesher (house-spec + dice). */
  nonMinorGeneric: number;
  byGebied: Record<string, { pands: number; routes: Record<string, number>; reasons: Record<string, number> }>;
  retailConflict: { pands: number; faces: number };
  stages: Record<string, number>;
}
export function summarize(rows: readonly LedgerRow[]): LedgerSummary {
  const s: LedgerSummary = { pands: rows.length, buurten: new Set(rows.map(r => r.buurt)).size, routes: {}, reasons: {}, nonMinorGeneric: 0, byGebied: {}, retailConflict: { pands: 0, faces: 0 }, stages: {} };
  for (const r of ROUTES) s.routes[r] = 0;
  const faces = new Set<string>();
  for (const r of rows) {
    inc(s.routes, r.route);
    if (r.route === 'house-spec' || r.route === 'dice') s.nonMinorGeneric++;
    const g = s.byGebied[r.gebied] ??= { pands: 0, routes: {}, reasons: {} };
    g.pands++; inc(g.routes, r.route);
    if (r.reason) { inc(s.reasons, r.reason); inc(g.reasons, r.reason); }
    if (r.reason === 'auto-place-held') inc(s.stages, (r.detail ?? '').split(':')[0] || '?');
    if (r.reason === 'retail-conflict') { s.retailConflict.pands++; if (r.face) faces.add(r.face); }
  }
  s.retailConflict.faces = faces.size;
  return s;
}

export function summaryMarkdown(s: LedgerSummary, notes: readonly string[] = []): string {
  const gebieden = Object.keys(s.byGebied).sort();
  const L: string[] = [];
  L.push(`# Ring ledger, ${new Date().toISOString().slice(0, 10)}`, '', `${s.pands} pands in ${s.buurten} buurten of the seven ride-priority gebieden; ${s.nonMinorGeneric} non-minor pands on the generic mesher (house-spec + dice), ${s.routes.dice} of them on dice alone.`, '');
  L.push('## Routes', '', `| route | ${gebieden.join(' | ')} | total |`, `|---|${gebieden.map(() => '---').join('|')}|---|`);
  for (const r of ROUTES) L.push(`| ${r} | ${gebieden.map(g => s.byGebied[g].routes[r] ?? 0).join(' | ')} | ${s.routes[r] ?? 0} |`);
  L.push(`| **pands** | ${gebieden.map(g => s.byGebied[g].pands).join(' | ')} | ${s.pands} |`, '');
  L.push('## Why still generic (house-spec, dice, minor)', '', `| reason | ${gebieden.join(' | ')} | total |`, `|---|${gebieden.map(() => '---').join('|')}|---|`);
  for (const r of REASONS) L.push(`| ${r} | ${gebieden.map(g => s.byGebied[g].reasons[r] ?? 0).join(' | ')} | ${s.reasons[r] ?? 0} |`);
  L.push('', `Retail conflict: ${s.retailConflict.pands} pands on ${s.retailConflict.faces} faces with no chunk carry a retail template the census draws.`, '');
  L.push('Auto-place holds by stage: ' + Object.entries(s.stages).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '), '');
  if (notes.length) L.push('## Notes', '', ...notes.map(n => `- ${n}`), '');
  return L.join('\n');
}
