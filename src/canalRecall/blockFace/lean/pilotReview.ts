/**
 * The lean pilot review (plan step "David's pilot page"): one record per pilot face with its photo, render and overlay,
 * the measured tokens and per-stage model table, the judge's verdict and Claude's own photo-vs-render read; David's
 * good / wrong mark and pins come back through the local server (scripts/block-face/lean/pilot-review/server.ts) into
 * review-data/lean-pilot/marks.json. This module holds the record types and the pure write logic (validation,
 * revision check) so the server stays a thin adapter and the logic is tested.
 */

export interface StageRow { stage: string; model: string; calls: number; tokens: number }
export interface PilotFace {
  /** Entry key: the face id, or `<face>~<variant>` when one face is shown more than one way. */
  key: string;
  face: string;
  /** Which way this entry shows the face (`chunk with its kit shopfront`, `held as retail-conflict`, `lean vs lane`). */
  variant?: string;
  street: string;
  status: string;
  why: string;
  /** Tokens of the run shown (its own ledger account). */
  tokens: number;
  /** Every run of this face this round, the shown one included (round 2 reruns after kit fixes). */
  roundTokens: number;
  /** Ledger accounts summed into `tokens` and `stages` (a rerun keeps its own `<face>#rN` account). */
  accounts: string[];
  stages: StageRow[];
  judge: {verdict: string; holds: number[]; note: string} | null;
  /** Claude's photo-vs-render read before the page was called ready. */
  read: string;
  plots: {n: number; pandId: string; address: string; px: [number, number]}[];
  /** Repo-relative images (snapshotted under artifacts/lean-pilot/<key>/ so a later rerun cannot change them), all the strip's size and registered to it. */
  images: {photo: string; render: string | null; overlay: string | null; /** the lane face's own render (schuyt-18-34: lean vs lane) */ lane?: string};
  stripDate: string;
  /** Strip width in pixels (the plots' px are in it). */
  stripWidth: number;
}
export interface PilotManifest { generatedAt: string; budget: {roundTokens: number; spent: number}; faces: PilotFace[] }

export const MARKS = ['good', 'wrong'] as const;
export const LAYERS = ['photo', 'render', 'overlay', 'lane'] as const;
export type Mark = typeof MARKS[number];
export interface Pin { id: string; x: number; y: number; layer: typeof LAYERS[number]; note: string; at: string }
export interface FaceMarks { mark: Mark | null; note: string; pins: Pin[]; at: string }
export interface MarksDoc { revision: number; faces: Record<string, FaceMarks> }

export class ReviewError extends Error { constructor(public status: number, message: string) { super(message); } }

const FACE_ID = /^[a-z0-9~-]+$/;

/** Applies one write to the marks document; throws ReviewError (409 on a stale revision, 400 on a bad value). */
export function applyWrite(doc: MarksDoc, faces: Set<string>, w: {face: string; expectedRevision: number; mark?: Mark | null; note?: string; addPin?: Omit<Pin, 'id' | 'at'>; removePin?: string}, now: string): MarksDoc {
  if (!FACE_ID.test(w.face) || !faces.has(w.face)) throw new ReviewError(404, `unknown face ${w.face}`);
  if (w.expectedRevision !== doc.revision) throw new ReviewError(409, `stale revision ${w.expectedRevision} (now ${doc.revision}); reload`);
  if (w.mark !== undefined && w.mark !== null && !MARKS.includes(w.mark)) throw new ReviewError(400, `mark must be good, wrong or null`);
  if (w.note !== undefined && (typeof w.note !== 'string' || w.note.length > 4000)) throw new ReviewError(400, 'note: a string under 4000 characters');
  const cur: FaceMarks = doc.faces[w.face] ?? {mark: null, note: '', pins: [], at: now};
  const pins = [...cur.pins];
  if (w.addPin) {
    const p = w.addPin;
    if (!(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) || !LAYERS.includes(p.layer) || typeof p.note !== 'string' || p.note.length > 2000) throw new ReviewError(400, 'pin: x, y in [0, 1], layer photo|render|overlay|lane, a note');
    pins.push({id: `p${Date.parse(now).toString(36)}${pins.length}`, x: +p.x.toFixed(4), y: +p.y.toFixed(4), layer: p.layer, note: p.note, at: now});
  }
  if (w.removePin !== undefined) {
    const i = pins.findIndex(p => p.id === w.removePin);
    if (i < 0) throw new ReviewError(404, `no pin ${w.removePin}`);
    pins.splice(i, 1);
  }
  const next: FaceMarks = {mark: w.mark !== undefined ? w.mark : cur.mark, note: w.note ?? cur.note, pins, at: now};
  return {revision: doc.revision + 1, faces: {...doc.faces, [w.face]: next}};
}

/** Per-stage model table from ledger rows (uncached calls that spent tokens: a cache hit or a refused launch spent nothing). */
export function stageTable(rows: {stage: string; model: string; face?: string; cached: boolean; usage: {total: number}}[], accounts: string[]): StageRow[] {
  const by = new Map<string, StageRow>();
  for (const r of rows) {
    if (r.cached || !r.usage.total || !r.face || !accounts.includes(r.face)) continue;
    const k = `${r.stage}\u0000${r.model}`;
    const s = by.get(k) ?? {stage: r.stage, model: r.model, calls: 0, tokens: 0};
    s.calls++; s.tokens += r.usage.total; by.set(k, s);
  }
  return [...by.values()];
}
