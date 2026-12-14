/**
 * A shopfront on a kit house's side street face (kitRetail.ts `sideStreetFaces`): PC Hooftstraat 29's Hobbemastraat
 * face is one shop window run in the panorama and a blank brown wall in the chunk.
 *
 * Ground storey only, on the wall plane that stands there (rear.ts `wallAt`, so it neither floats nor sinks): the pui
 * in the front's shop paint, the glass split into panes about 2.2 m wide, the fascia band over it in the front's
 * fascia paint, and the live name lettered on it (signage.ts glyphs). 0.3 m corner piers stay wall at both ends. The
 * uppers of the side face are the house's own business (building modelling), not this component's.
 *
 * Depth (lane kitretail-gate-20261212): the pui used to be three sheets laid on the brick 2, 3.5 and 4.5 cm out, so
 * board against brick and glass against board were 1.5-2 cm apart, under the GLB audit's z-fight tolerances (2 cm
 * coplanar, 3 cm tight): 31-104 m2 of flicker per `.kr.glb`. The pui is now an applied shopfront, a closed box
 * `puiDepthM` deep standing on the wall (ends and top closed, the back open against the brick): its face is the riser,
 * mullions and head, each pane a hole in it with reveals `revealM` deep and the glass at their back, so the glass stands
 * `puiDepthM - revealM` off the brick and nothing lies within 3 cm of another face. The fascia is the top of the same
 * face; the lettering stands `lettersProudM` in front of it. The look from the street (pui, panes, fascia, name) is the
 * same, with real depth.
 */
import * as T from 'three';
import {wallAt} from '../blockFace/rear.ts';
import {letteringGeometry, logoQuadGeometry} from '../buildingRecipe/signage.ts';
import {signLogoFor, type SignLogoSpec} from '../buildingRecipe/signLogos.ts';
import {lettersFor, type SideFace} from './kitRetail.ts';

export const CORNER_SHOP = {pierM: 0.3, riserM: 0.45, fasciaM: 0.5, gapM: 0.06, paneM: 2.2, mullionM: 0.09, minSpanM: 2, puiDepthM: 0.16, revealM: 0.07, lettersProudM: 0.04};

export interface CornerShopStyle { pui: string; fascia: string; glass: string; letters?: string; sign?: string | null }
export interface CornerShopReport { lengthM: number; spanM: number; panes: number; triangles: number; skipped?: 'short' | 'no-wall' | 'stepped-wall' | 'low-wall' | 'party-wall'; /** Metres cut off the side where a face neighbour stands against it (`clearOfNeighbours`). */ clippedM?: number }

/** Add one side-face shopfront to a recipe group (recipe-local: x east, z south of `anchorRD`, y up from the pand's ground). */
export function addCornerShop(group: T.Group, side: SideFace, anchorRD: [number, number], groundStoreyM: number, style: CornerShopStyle, pandId: string): CornerShopReport {
  const c = CORNER_SHOP, local = (p: readonly number[]): [number, number] => [p[0] - anchorRD[0], anchorRD[1] - p[1]];
  const n: [number, number] = [side.n[0], -side.n[1]], t: [number, number] = [n[1], -n[0]];
  const la = local(side.a), lb = local(side.b);
  // Lay out from the viewer's left (t is the viewer's right, facing the wall from the street).
  const [p0, p1] = (lb[0] - la[0]) * t[0] + (lb[1] - la[1]) * t[1] >= 0 ? [la, lb] : [lb, la];
  const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), span = len - 2 * c.pierM;
  const report: CornerShopReport = {lengthM: +len.toFixed(2), spanM: +Math.max(0, span).toFixed(2), panes: 0, triangles: 0};
  if (span < c.minSpanM) return {...report, skipped: 'short'};
  const probes = [c.pierM, len / 2, len - c.pierM].map(s => wallAt(group, [p0[0] + t[0] * s, p0[1] + t[1] * s], n));
  if (probes.some(w => Number.isNaN(w.off))) return {...report, skipped: 'no-wall'};
  const offs = probes.map(w => w.off);
  if (Math.max(...offs) - Math.min(...offs) > 0.03) return {...report, skipped: 'stepped-wall'};
  const off = offs.reduce((s, v) => s + v, 0) / 3, wallTop = Math.min(...probes.map(w => w.top));
  const top = Math.min(groundStoreyM - 0.15, wallTop - 0.3);
  if (top < c.riserM + c.fasciaM + 1.2) return {...report, skipped: 'low-wall'};
  const P = (s: number, y: number, z: number) => [p0[0] + t[0] * s + n[0] * (off + z), y, p0[1] + t[1] * s + n[1] * (off + z)];
  // Every quad is wound to face `out` (read off its own corners, as the game culls back faces): +n out of the wall,
  // +t / -t the box ends, +y its top, and the reveals into their opening.
  const N3 = [n[0], 0, n[1]], T3 = [t[0], 0, t[1]];
  const face = (pos: number[], q: number[][], out: number[]) => {
    const u = q[1].map((v, k) => v - q[0][k]), w = q[2].map((v, k) => v - q[0][k]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const [a, b, cc, d] = c[0] * out[0] + c[1] * out[1] + c[2] * out[2] >= 0 ? q : [q[0], q[3], q[2], q[1]];
    pos.push(...a, ...b, ...cc, ...a, ...cc, ...d);
  };
  const front = (pos: number[], s0: number, s1: number, y0: number, y1: number, z: number) => face(pos, [P(s0, y0, z), P(s1, y0, z), P(s1, y1, z), P(s0, y1, z)], N3);
  const end = (pos: number[], s: number, y0: number, y1: number, z0: number, z1: number, out: number[]) => face(pos, [P(s, y0, z0), P(s, y0, z1), P(s, y1, z1), P(s, y1, z0)], out);
  const level = (pos: number[], s0: number, s1: number, y: number, z0: number, z1: number, out: number[]) => face(pos, [P(s0, y, z0), P(s1, y, z0), P(s1, y, z1), P(s0, y, z1)], out);
  const board: number[] = [], glass: number[] = [], fascia: number[] = [];
  const s0 = c.pierM, s1 = len - c.pierM, glassTop = top - c.fasciaM - c.gapM, D = c.puiDepthM, G = D - c.revealM, fasciaBottom = top - c.fasciaM;
  const panes = Math.max(1, Math.round(span / c.paneM)), w = (span - (panes + 1) * c.mullionM) / panes;
  // The pui's face: riser, head, the mullions between the pane holes, and the fascia band on top.
  front(board, s0, s1, 0, c.riserM, D);
  front(board, s0, s1, glassTop, fasciaBottom, D);
  front(fascia, s0, s1, fasciaBottom, top, D);
  for (let k = 0; k <= panes; k++) { const a = s0 + k * (w + c.mullionM); front(board, a, a + c.mullionM, c.riserM, glassTop, D); }
  // Each pane: a hole with reveals back to the glass.
  for (let k = 0; k < panes; k++) {
    const a = s0 + c.mullionM + k * (w + c.mullionM), b = a + w;
    front(glass, a, b, c.riserM, glassTop, G);
    level(board, a, b, c.riserM, G, D, [0, 1, 0]);
    level(board, a, b, glassTop, G, D, [0, -1, 0]);
    end(board, a, c.riserM, glassTop, G, D, T3);
    end(board, b, c.riserM, glassTop, G, D, T3.map(v => -v));
  }
  // The box: its ends (pui, the fascia part in the fascia paint) and its top, back to the brick.
  for (const [s, out] of [[s0, T3.map(v => -v)], [s1, T3]] as const) { end(board, s, 0, fasciaBottom, 0, D, out); end(fascia, s, fasciaBottom, top, 0, D, out); }
  level(fascia, s0, s1, top, 0, D, [0, 1, 0]);
  const meshes: [number[], string, string, string][] = [[board, style.pui, 'shop', 'board'], [glass, style.glass, 'glass', 'glass'], [fascia, style.fascia, 'shop', 'fascia']];
  if (style.sign) {
    const mid = (s0 + s1) / 2, yMid = top - c.fasciaM / 2;
    const colour = style.letters ?? lettersFor(style.fascia);
    const logo = signLogoFor(style.sign);
    if (logo) {
      const maxH = Math.min(0.36, c.fasciaM * 0.72), maxW = (span - 0.24) * 0.72;
      let lw = maxH * logo.aspect, lh = maxH;
      if (lw > maxW) { lw = maxW; lh = lw / logo.aspect; }
      const quad = logoQuadGeometry(lw, lh);
      const pos: number[] = [];
      for (let i = 0; i < quad.positions.length; i += 3) pos.push(...P(mid + quad.positions[i], yMid + quad.positions[i + 1], D + c.lettersProudM + quad.positions[i + 2]));
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(quad.uvs, 2));
      g.computeVertexNormals();
      const spec: SignLogoSpec = {slug: logo.slug, colour, file: logo.file, ...(logo.keepColor ? {keepColor: true} : {})};
      const m = new T.Mesh(g, new T.MeshStandardMaterial({color: colour, roughness: 0.6}));
      m.name = 'shop/corner-logo';
      m.userData = {component: 'cornerShop', surface: 'signLogo', pandId, signLogo: spec};
      group.add(m);
      report.triangles += quad.triangles;
    } else {
      const l = letteringGeometry({text: style.sign, heightM: Math.min(0.34, c.fasciaM * 0.55), maxWidthM: (span - 0.24) * 0.7});
      const letters: number[] = [];
      for (let i = 0; i < l.positions.length; i += 3) letters.push(...P(mid + l.positions[i], yMid + l.positions[i + 1], D + c.lettersProudM + l.positions[i + 2]));
      meshes.push([letters, colour, 'sign', 'lettering']);
    }
  }
  for (const [pos, colour, surface, part] of meshes) {
    if (!pos.length) continue;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({color: colour, roughness: surface === 'glass' ? 0.2 : 0.8}));
    m.name = `shop/corner-${part}`; m.userData = {component: 'cornerShop', surface, pandId};
    group.add(m);
    report.triangles += pos.length / 9;
  }
  return {...report, panes};
}

/** Distance from p to segment ab where p's foot falls on it; Infinity past its ends (a wall continuing the side's line). */
const besideDist = (p: readonly number[], a: readonly number[], b: readonly number[]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, u = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : -1;
  return u <= 1e-6 || u >= 1 - 1e-6 ? Infinity : Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy);
};
const segDist = (p: readonly number[], a: readonly number[], b: readonly number[]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, u = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy);
};
/** Inside the ring by more than 5 cm (a point on its outline, a shared corner, is not inside). */
const inRing = (p: readonly number[], r: readonly (readonly number[])[]) => {
  if (r.some((q, i) => segDist(p, q, r[(i + 1) % r.length]) <= 0.05)) return false;
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
  return inside;
};

/**
 * The run of a side face (RD) clear of the face's other pands (lane kitretail-gate-20261212): a point of the side within
 * `reachM` of a neighbour's footprint edge, or inside it, has that neighbour's wall against it, and a shopfront there is
 * drawn inside the neighbour (evertsen-68-92 Jan Evertsenstraat 140338: its BAG flank is the party wall of 101228 in
 * sub-segments the side search did not match, so the shop stood in 101228's mass; with depth that is 30 m2 of
 * interference). Returns the longest clear run, the side unchanged when all of it is clear, or null when none is.
 */
export function clearOfNeighbours<S extends SideFace>(side: S, rings: readonly (readonly (readonly number[])[])[], reachM = 0.25, stepM = 0.1): S | null {
  const len = Math.hypot(side.b[0] - side.a[0], side.b[1] - side.a[1]), n = Math.max(2, Math.ceil(len / stepM));
  const at = (k: number) => [side.a[0] + (side.b[0] - side.a[0]) * k / n, side.a[1] + (side.b[1] - side.a[1]) * k / n];
  // Only a neighbour edge running along the side (within ~25 degrees) and beside it stands against it: a neighbour's wall
  // meeting the side's end square on, or continuing its line, is the corner the 0.3 m pier keeps clear.
  const ux = (side.b[0] - side.a[0]) / len, uy = (side.b[1] - side.a[1]) / len;
  const along = (q: readonly number[], r: readonly number[]) => { const dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy); return l > 1e-6 && Math.abs(dx * ux + dy * uy) / l > 0.9; };
  const clear = Array.from({length: n + 1}, (_, k) => { const p = at(k); return !rings.some(r => inRing(p, r) || r.some((q, i) => along(q, r[(i + 1) % r.length]) && besideDist(p, q, r[(i + 1) % r.length]) <= reachM)); });
  if (clear.every(Boolean)) return side;
  let best: [number, number] | null = null;
  for (let k = 0; k <= n;) {
    if (!clear[k]) { k++; continue; }
    let e = k; while (e + 1 <= n && clear[e + 1]) e++;
    if (!best || e - k > best[1] - best[0]) best = [k, e];
    k = e + 1;
  }
  if (!best || best[1] === best[0]) return null;
  const a = at(best[0]) as S['a'], b = at(best[1]) as S['b'];
  return {...side, a, b, lengthM: +Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(2)};
}
