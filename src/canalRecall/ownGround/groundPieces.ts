// The small broken pieces a rider sees, counted on one built cell (pure, Node-only, no runtime import). groundSurvey.ts
// compares areas; these are the faults too small, too thin or too vertical for it. All on a raster of PIECES_RES_M samples:
//
//   hole     nothing drawn at all: the sky shows through the floor
//   gap      a step of STEP_MIN_M or more down to the road with no face standing in it (`sky`: nothing runs on under the
//            upper one either, so the sky shows through the slit)
//   hanging  the same step with a face that stops short of the ground: the kerb or slab stands free
//   shard    a patch of land, grass or paving showing through the road, or any other wrong patch, under LOOSE_MAX_M2
//   raised   paving the survey puts on a deck, drawn on the ground over the street there
//   verge    a kerb between the road and a grass verge, which the street does not have
//   needle   a corner of pavement sharper than NEEDLE_DEG sticking into the road
//   red      a loose piece of red cycle surface where the survey has none
import { GROUND_LAYERS, type BuiltCell } from './groundCell.js';
import { fillRings, RAISED_M, RAISED_OVER_RELIEF_M, SURVEY_CLASSES, type DrawnRaster, type Raster, type SurveyRaster } from './groundSurvey.js';

type Vec2 = [number, number];
export const PIECES_RES_M = 0.25;
export const STEP_MIN_M = 0.05, STEP_MAX_M = 1.5, LOOSE_MIN_M2 = 0.4, LOOSE_MAX_M2 = 12;
/** A corner this sharp or sharper, with both its sides at least LEG_M long, is a needle. */
export const NEEDLE_DEG = 70, LEG_M = 1, RED_MAX_M2 = 4;
/** Wider than this, what hides a cycle path is a deck and not the edge of one. */
export const EDGE_STRIP_M = 1.25;
export interface SurveyPolygon { c: string; h: number; rings: readonly (readonly Vec2[])[] }
const ROAD_LEVEL = new Set(['carriage', 'parking', 'cycle']), PAVED_RAISED = new Set(['square', 'foot', 'berm', 'island']), PAVEMENT = new Set(['foot', 'square', 'pedestrian', 'island', 'berm']);
const C = Object.fromEntries(SURVEY_CLASSES.map((c, i) => [c, i])) as Record<(typeof SURVEY_CLASSES)[number], number>;
const WATER = new Set(['water', 'pond'].map(l => GROUND_LAYERS.indexOf(l as never)));

export interface Piece { kind: 'hole' | 'gap' | 'hanging' | 'shard' | 'raised' | 'verge' | 'needle' | 'red'; /** m², or metres for gap, hanging and verge. */ size: number; x: number; y: number; what: string }

/** Lowest and highest point of the upright triangles over each sample (every layer: kerbs, quays, skirts, deck bodies), as runs that touch. */
export function faceRaster(layers: BuiltCell['layers'], r: Raster): { lo: Float32Array; hi: Float32Array } {
  const n = r.w * r.h, lo = new Float32Array(n).fill(Infinity), hi = new Float32Array(n).fill(-Infinity);
  for (const l of GROUND_LAYERS) {
    const m = layers[l];
    if (!m?.indices) continue;
    const P = m.positions, I = m.indices;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (Math.abs(nz) > 0.5 * Math.hypot(nx, ny)) continue;
      // Along each edge: a kerb face is a pair of such triangles, so its edges give its foot and its head everywhere.
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        const len = Math.hypot(P[q] - P[p], P[q + 1] - P[p + 1]), steps = Math.max(1, Math.ceil(len / (r.res / 2)));
        for (let s = 0; s <= steps; s++) {
          const f = s / steps, i = Math.floor((P[p] + (P[q] - P[p]) * f - r.x0) / r.res), j = Math.floor((P[p + 1] + (P[q + 1] - P[p + 1]) * f - r.y0) / r.res);
          if (i < 0 || j < 0 || i >= r.w || j >= r.h) continue;
          const k = j * r.w + i, z = P[p + 2] + (P[q + 2] - P[p + 2]) * f;
          if (z < lo[k]) lo[k] = z;
          if (z > hi[k]) hi[k] = z;
        }
      }
    }
  }
  return { lo, hi };
}

/** Groups flagged samples (8 neighbours); `join` is how far apart, in samples, two may lie and still be one. */
export function groups(r: Raster, flag: Uint8Array, join = 1): number[][] {
  const seen = new Uint8Array(flag.length), out: number[][] = [];
  for (let k0 = 0; k0 < flag.length; k0++) {
    if (!flag[k0] || seen[k0]) continue;
    const g = [k0]; seen[k0] = 1;
    for (let n = 0; n < g.length; n++) {
      const i = g[n] % r.w, j = (g[n] - i) / r.w;
      for (let y = Math.max(0, j - join); y <= Math.min(r.h - 1, j + join); y++) for (let x = Math.max(0, i - join); x <= Math.min(r.w - 1, i + join); x++) { const k = y * r.w + x; if (flag[k] && !seen[k]) { seen[k] = 1; g.push(k); } }
    }
    out.push(g);
  }
  return out;
}

/** Does the group lie against a sample `is` holds for? */
const touches = (r: Raster, g: readonly number[], is: (k: number) => boolean) => g.some(k => is(k - 1) || is(k + 1) || is(k - r.w) || is(k + r.w));
/** Does it lie against them along half its length or more, and not just end there? */
const liesAlong = (r: Raster, g: readonly number[], is: (k: number) => boolean) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const k of g) { const x = k % r.w, y = Math.floor(k / r.w); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return 2 * g.filter(k => touches(r, [k], is)).length >= Math.max(x1 - x0, y1 - y0) + 1;
};
const middle = (r: Raster, g: readonly number[]): Vec2 => { const k = g[g.length >> 1]; return [r.x0 + (k % r.w + 0.5) * r.res, r.y0 + (Math.floor(k / r.w) + 0.5) * r.res]; };
/** Wide enough to see: two samples across somewhere, so the raster's own stair-steps along an edge do not count. */
const thick = (r: Raster, flag: Uint8Array, g: readonly number[]) => g.some(k => flag[k + 1] && flag[k + r.w] && flag[k + r.w + 1]);

/** `built`: samples under a building or within half a metre of one, where nobody sees the ground. `roads`, `kerbs`: the cell's road polygons and those around it.
 *  `elsewhere`: samples a neighbouring cell draws: a green area over its edge into this one, a square of the land grid with its middle there. */
export function groundPieces(cell: Pick<BuiltCell, 'layers'>, r: Raster, s: SurveyRaster, d: DrawnRaster, drawn: Uint8Array, wrong: Uint8Array, roads: readonly SurveyPolygon[], kerbs: readonly (readonly Vec2[])[], relief: (x: number, y: number) => number, built: Uint8Array, elsewhere?: Uint8Array): Piece[] {
  const n = r.w * r.h, out: Piece[] = [], a = r.res * r.res, name = (k: number) => (d.layer[k] === 255 ? 'nothing' : GROUND_LAYERS[d.layer[k]]);
  // A bridge or viaduct cuts what lies under it into pieces, as seen from above.
  const structure = (k: number) => drawn[k] === C.rail || drawn[k] === C.deck;
  const hole = new Uint8Array(n);
  for (let k = 0; k < n; k++) if (d.layer[k] === 255 && s.other[k] === 0 && s.cls[k] !== C.water && !built[k] && !elsewhere?.[k]) hole[k] = 1;
  // Slivers between a quay's wall and the water are left out: the wall hides them from the street.
  for (const g of groups(r, hole)) if (g.length * a >= LOOSE_MIN_M2 / 2 && thick(r, hole, g) && !(g.length * a < LOOSE_MAX_M2 && touches(r, g, k => WATER.has(d.layer[k])))) { const [x, y] = middle(r, g); out.push({ kind: 'hole', size: g.length * a, x, y, what: SURVEY_CLASSES[s.cls[g[g.length >> 1]]] }); }

  const face = faceRaster(cell.layers, r), gap = new Uint8Array(n), hanging = new Uint8Array(n), sky = new Uint8Array(n);
  const step = (k: number, off: number) => {
    const p = k + off, up = d.z[k] >= d.z[p] ? k : p, dn = up === k ? p : k, hi = d.z[up], lo = d.z[dn], dz = hi - lo;
    if (!(dz >= STEP_MIN_M && dz <= STEP_MAX_M) || WATER.has(d.layer[dn]) || WATER.has(d.layer[up]) || s.other[k] === 1 || s.other[p] === 1 || built[k] || built[p]) return;
    // The far edge of a pavement, over a yard or a quay's coping, faces away from the street.
    if (drawn[dn] !== C.road && drawn[dn] !== C.cycle) return;
    // A slope is no step: what the two surfaces rise by on either side does not count.
    const out1 = up === k ? k - off : p + off, out2 = up === k ? p + off : k - off;
    const rise = (Number.isFinite(d.z[out1]) ? Math.abs(d.z[out1] - hi) : 0) + (Number.isFinite(d.z[out2]) ? Math.abs(d.z[out2] - lo) : 0);
    if (dz < STEP_MIN_M + rise) return;
    let fl = Infinity, fh = -Infinity;
    for (const c of [k, p]) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const q = c + y * r.w + x; if (q >= 0 && q < n && face.hi[q] > lo + 0.01 && face.lo[q] < hi - 0.01) { if (face.lo[q] < fl) fl = face.lo[q]; if (face.hi[q] > fh) fh = face.hi[q]; } }
    const open = Math.max(0, Math.min(fl, hi) - lo) + Math.max(0, hi - Math.max(fh, lo));
    if (fl === Infinity ? dz < STEP_MIN_M : open < STEP_MIN_M) return;
    if (fl === Infinity) { gap[up] = 1; if (!(d.low[up] < hi - 0.03)) sky[up] = 1; } else hanging[up] = 1;
  };
  for (let j = 2; j < r.h - 2; j++) for (let i = 2; i < r.w - 2; i++) { const k = j * r.w + i; step(k, 1); step(k, r.w); }
  for (const [kind, flag] of [['gap', gap], ['hanging', hanging]] as const) for (const g of groups(r, flag, 2)) {
    const len = g.length * r.res * 0.85; // a slanting edge takes more samples than its length
    if (len < 1) continue;
    const k = g[g.length >> 1], [x, y] = middle(r, g);
    out.push({ kind, size: len, x, y, what: `${kind === 'gap' && g.filter(q => sky[q]).length * 2 > g.length ? 'sky, ' : ''}${name(k)}` });
  }

  for (const g of groups(r, wrong)) {
    if (g.length * a < LOOSE_MIN_M2 || g.length * a > LOOSE_MAX_M2 || !thick(r, wrong, g) || g.some(k => built[k])) continue;
    // Red across a junction's mouth is meant (cycleThrough.ts), and what a structure hides is no patch.
    const k = g[g.length >> 1], [x, y] = middle(r, g);
    if (structure(k) || (drawn[k] === C.cycle && s.cls[k] === C.road)) continue;
    out.push({ kind: 'shard', size: g.length * a, x, y, what: `${SURVEY_CLASSES[s.cls[k]]} drawn as ${name(k)}` });
  }

  // What the survey's road polygons say, on the ground and over it.
  const ground = new Uint8Array(n), up = new Uint8Array(n);
  for (const p of roads) { const low = ROAD_LEVEL.has(p.c); if (p.h === 0) fillRings(r, p.rings, k => { ground[k] = low ? 1 : p.c === 'verge' ? 2 : 3; }); else if (PAVED_RAISED.has(p.c)) fillRings(r, p.rings, k => { up[k] = 1; }); }
  const raised = new Uint8Array(n);
  for (let k = 0; k < n; k++) if (up[k] && ground[k] === 1 && drawn[k] === C.footway && Math.abs(d.z[k] - relief(r.x0 + (k % r.w + 0.5) * r.res, r.y0 + (Math.floor(k / r.w) + 0.5) * r.res)) < 0.5) raised[k] = 1;
  for (const g of groups(r, raised)) if (g.length * a >= LOOSE_MIN_M2) { const [x, y] = middle(r, g); out.push({ kind: 'raised', size: g.length * a, x, y, what: name(g[0]) }); }

  const red = new Uint8Array(n);
  // The surveyed cycle path running on under the thin edge of a bridge that is not drawn: the red is in its right place, and what is missing is the edge, which `deckless`
  // counts on these very samples (the same limits). Only a strip narrower than EDGE_STRIP_M, and only where the path beside it is red too: along half its length:
  // a sliver of red showing through a drawn deck (52.310650, 4.960200) and a wedge between two halves of one (52.298781, 4.943633) are loose pieces, and so is red up on a deck.
  const path = new Uint8Array(n), under = new Uint8Array(n);
  for (const p of roads) if (p.h === 0 && p.c === 'cycle') fillRings(r, p.rings, k => { path[k] = 1; });
  for (let k = 0; k < n; k++) if (drawn[k] === C.cycle && s.cls[k] !== C.cycle && s.other[k] !== 1) {
    red[k] = 1;
    if (path[k] && s.stack[k] && !(d.z[k] - d.low[k] >= RAISED_M) && !(d.z[k] - relief(r.x0 + (k % r.w + 0.5) * r.res, r.y0 + (Math.floor(k / r.w) + 0.5) * r.res) >= RAISED_OVER_RELIEF_M)) under[k] = 1;
  }
  const onPath = (k: number) => drawn[k] === C.cycle && s.cls[k] === C.cycle, across = Math.round(EDGE_STRIP_M / r.res);
  const wide = (k: number) => { for (let y = 0; y < across; y++) for (let x = 0; x < across; x++) if (!under[k + y * r.w + x]) return false; return true; };
  for (const g of groups(r, under)) if (liesAlong(r, g, onPath) && !g.some(wide)) for (const k of g) red[k] = 0;
  for (const g of groups(r, red)) if (g.length * a >= LOOSE_MIN_M2 && g.length * a < RED_MAX_M2 && thick(r, red, g) && !touches(r, g, structure)) { const [x, y] = middle(r, g); out.push({ kind: 'red', size: g.length * a, x, y, what: `on ${SURVEY_CLASSES[s.cls[g[g.length >> 1]]]}` }); }

  const at = (x: number, y: number) => { const i = Math.floor((x - r.x0) / r.res), j = Math.floor((y - r.y0) / r.res); return i < 0 || j < 0 || i >= r.w || j >= r.h ? 0 : ground[j * r.w + i]; };
  for (const line of kerbs) {
    let len = 0, on: Vec2 | null = null;
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i], dx = line[i + 1][0] - ax, dy = line[i + 1][1] - ay, L = Math.hypot(dx, dy), m = Math.max(1, Math.round(L));
      for (let q = 0; q < m; q++) {
        const x = ax + dx * (q + 0.5) / m, y = ay + dy * (q + 0.5) / m, nx = -dy / L * 0.4, ny = dx / L * 0.4, one = at(x + nx, y + ny), two = at(x - nx, y - ny);
        if ((one === 1 && two === 2) || (one === 2 && two === 1)) { len += L / m; on ??= [x, y]; }
      }
    }
    if (on && len >= 1) out.push({ kind: 'verge', size: len, x: on[0], y: on[1], what: 'kerb' });
  }
  for (const p of roads) if (p.h === 0 && PAVEMENT.has(p.c)) for (const q of sharpCorners(p.rings[0] as Vec2[])) if (q.outside.every(o => at(o[0], o[1]) === 1)) out.push({ kind: 'needle', size: 1, x: q.at[0], y: q.at[1], what: q.deg < 25 ? 'under 25' : q.deg < 45 ? '25 to 45' : '45 to 70' });
  return out;
}

/** The sharp outward corners of a ring, with a spot just inside each and three just outside it (beyond the tip and beside both legs). */
export function sharpCorners(ring: readonly Vec2[]): { at: Vec2; deg: number; inside: Vec2; outside: Vec2[] }[] {
  const pts = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.15; }), n = pts.length, out: ReturnType<typeof sharpCorners> = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
  for (let i = 0; i < n; i++) {
    const p = pts[(i + n - 1) % n], c = pts[i], q = pts[(i + 1) % n], ax = p[0] - c[0], ay = p[1] - c[1], bx = q[0] - c[0], by = q[1] - c[1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    if (la < LEG_M || lb < LEG_M) continue;
    const deg = Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / la / lb))) * 180 / Math.PI;
    if (deg > NEEDLE_DEG || (bx * ay - by * ax) * area <= 0) continue;
    const u: Vec2 = [ax / la, ay / la], v: Vec2 = [bx / lb, by / lb], m = Math.hypot(u[0] + v[0], u[1] + v[1]) || 1, w: Vec2 = [(u[0] + v[0]) / m, (u[1] + v[1]) / m];
    // Beside a leg: 1 m along it and half a metre away from the other one.
    const beside = (e: Vec2, f: Vec2): Vec2 => { let nx = -e[1], ny = e[0]; if (nx * f[0] + ny * f[1] > 0) { nx = -nx; ny = -ny; } return [c[0] + e[0] + nx * 0.4, c[1] + e[1] + ny * 0.4]; };
    out.push({ at: c, deg, inside: [c[0] + w[0] * 0.8, c[1] + w[1] * 0.8], outside: [[c[0] - w[0] * 0.5, c[1] - w[1] * 0.5], beside(u, v), beside(v, u)] });
  }
  return out;
}
