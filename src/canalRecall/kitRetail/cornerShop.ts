/**
 * A shopfront on a kit house's side street face (kitRetail.ts `sideStreetFaces`): PC Hooftstraat 29's Hobbemastraat
 * face is one shop window run in the panorama and a blank brown wall in the chunk.
 *
 * Ground storey only, on the wall plane that stands there (rear.ts `wallAt`, so it neither floats nor sinks): the pui
 * board in the front's shop paint, the glass split into panes about 2.2 m wide, the fascia band over it in the front's
 * fascia paint, and the live name lettered on it (signage.ts glyphs). 0.3 m corner piers stay wall at both ends. The
 * uppers of the side face are the house's own business (building modelling), not this component's.
 */
import * as T from 'three';
import {wallAt} from '../blockFace/rear.ts';
import {letteringGeometry} from '../buildingRecipe/signage.ts';
import {lettersFor, type SideFace} from './kitRetail.ts';

export const CORNER_SHOP = {pierM: 0.3, riserM: 0.45, fasciaM: 0.5, gapM: 0.06, paneM: 2.2, mullionM: 0.09, minSpanM: 2, boardProudM: 0.02, glassProudM: 0.035, fasciaProudM: 0.045, lettersProudM: 0.06};

export interface CornerShopStyle { pui: string; fascia: string; glass: string; letters?: string; sign?: string | null }
export interface CornerShopReport { lengthM: number; spanM: number; panes: number; triangles: number; skipped?: 'short' | 'no-wall' | 'stepped-wall' | 'low-wall' }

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
  const quad = (pos: number[], s0: number, s1: number, y0: number, y1: number, z: number) => pos.push(...P(s0, y0, z), ...P(s1, y0, z), ...P(s1, y1, z), ...P(s0, y0, z), ...P(s1, y1, z), ...P(s0, y1, z));
  const board: number[] = [], glass: number[] = [], fascia: number[] = [];
  const s0 = c.pierM, s1 = len - c.pierM, glassTop = top - c.fasciaM - c.gapM;
  quad(board, s0, s1, 0, top, c.boardProudM);
  const panes = Math.max(1, Math.round(span / c.paneM)), w = (span - (panes + 1) * c.mullionM) / panes;
  for (let k = 0; k < panes; k++) { const a = s0 + c.mullionM + k * (w + c.mullionM); quad(glass, a, a + w, c.riserM, glassTop, c.glassProudM); }
  quad(fascia, s0, s1, top - c.fasciaM, top, c.fasciaProudM);
  const meshes: [number[], string, string, string][] = [[board, style.pui, 'shop', 'board'], [glass, style.glass, 'glass', 'glass'], [fascia, style.fascia, 'shop', 'fascia']];
  if (style.sign) {
    const l = letteringGeometry({text: style.sign, heightM: Math.min(0.34, c.fasciaM * 0.55), maxWidthM: (span - 0.24) * 0.7});
    const letters: number[] = [], mid = (s0 + s1) / 2, yMid = top - c.fasciaM / 2;
    for (let i = 0; i < l.positions.length; i += 3) letters.push(...P(mid + l.positions[i], yMid + l.positions[i + 1], c.lettersProudM + l.positions[i + 2]));
    meshes.push([letters, style.letters ?? lettersFor(style.fascia), 'sign', 'lettering']);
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
