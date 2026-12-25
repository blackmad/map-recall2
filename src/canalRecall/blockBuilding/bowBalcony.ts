/**
 * A stack of round (bow) balconies (lane ride-notes-20261222; Eendrachtstraat 10-24, frame photo 2025: the middle of the
 * front opens into a recess with a column, and curved concrete balconies with glass rails stand in it under a round
 * canopy). One plan, half an ellipse standing out of the wall, repeated at every listed storey's floor line.
 *
 * Intent (per wall group, `bowBalconies`): {at, w, storeys, deep?, back?, skirt?, roof?, post?, colour?, rail?}
 *   at      = the stack's centre along the main panel, as a fraction of its width from the viewer's left; it may lie
 *             beside the panel (-0.5..1.5), where the recess between two panels is;
 *   w       = the stack's width as a fraction of the panel's (0.05..0.6);
 *   storeys = the floor lines that carry a balcony (1 = first floor);
 *   deep    = how far it stands out, as a fraction of an upper storey (0.2..0.9, default 0.55);
 *   back    = how far the floors reach back into the recess, same unit (0..0.9, default 0);
 *   skirt   = a curved band in the wall's own brick under the lowest balcony, same unit (0..0.6, default 0);
 *   roof    = a round canopy one storey over the top balcony;  post = a column up the middle;
 *   colour  = the concrete (default the stone colour);  rail = the rail's colour (default the frame colour).
 * Absent: nothing is drawn and the mesh is byte-identical.
 */
import type {PanelCtx} from './compose.ts';
import type {V3} from './mesh.ts';

export interface BowBalconyIntent {at: number; w: number; storeys: number[]; deep?: number; back?: number; skirt?: number; roof?: boolean; post?: boolean; colour?: string; rail?: string}
export interface BowBalconyFit {at: number; w: number; storeys: number[]; deep: number; back: number; skirt: number; roof: boolean; post: boolean; slot: string; railSlot: string; wallSlot: string}

export const BOW_BALCONY = {deep: 0.55, slabM: 0.3, railM: 1.0, railT: 0.05, skirtT: 0.2, postM: 0.35, roofOverM: 0.15, segments: 10, wallGapM: 0.02} as const;
const FIELDS = ['at', 'w', 'storeys', 'deep', 'back', 'skirt', 'roof', 'post', 'colour', 'rail'];
const HEX = /^#[0-9a-f]{6}$/i;

export function bowBalconyProblems(b: unknown, at: string, storeys: number | undefined): string[] {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return [`${at}: object {${FIELDS.join(', ')}}`];
  const a = b as Record<string, unknown>, out: string[] = [];
  for (const k of Object.keys(a)) if (!FIELDS.includes(k)) out.push(`${at}.${k}: unknown field (${FIELDS.join(', ')})`);
  const num = (k: string, lo: number, hi: number, need = false) => { const v = a[k]; if (v === undefined ? need : !(typeof v === 'number' && v >= lo && v <= hi)) out.push(`${at}.${k}: number ${lo}..${hi}`); };
  num('at', -0.5, 1.5, true); num('w', 0.05, 0.6, true); num('deep', 0.2, 0.9); num('back', 0, 0.9); num('skirt', 0, 0.6);
  const top = storeys ?? 40;
  if (!Array.isArray(a.storeys) || !a.storeys.length || a.storeys.some(s => !Number.isInteger(s) || s < 1 || s > top) || new Set(a.storeys).size !== a.storeys.length) out.push(`${at}.storeys: floor lines 1..${top}, each once`);
  for (const k of ['roof', 'post']) if (a[k] !== undefined && typeof a[k] !== 'boolean') out.push(`${at}.${k}: true or false`);
  for (const k of ['colour', 'rail']) if (a[k] !== undefined && !(typeof a[k] === 'string' && HEX.test(a[k] as string))) out.push(`${at}.${k}: #rrggbb`);
  return out;
}

export const fitBowBalconies = (b: BowBalconyIntent, slots: {slot: string; railSlot: string; wallSlot: string}): BowBalconyFit =>
  ({at: b.at, w: b.w, storeys: [...b.storeys].sort((x, y) => x - y), deep: b.deep ?? BOW_BALCONY.deep, back: b.back ?? 0, skirt: b.skirt ?? 0, roof: !!b.roof, post: !!b.post, ...slots});

/** The half ellipse from the viewer's right to left, `h` half as wide and `out` deep, on the panel's (u, d) axes. */
export function bowArc(uc: number, h: number, out: number, segments: number = BOW_BALCONY.segments): [number, number][] {
  const g = BOW_BALCONY.wallGapM;
  return Array.from({length: segments + 1}, (_, k) => { const a = Math.PI * k / segments; return [uc + h * Math.cos(a), g + (out - g) * Math.sin(a)]; });
}

type Uv = [number, number];
const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mid = (pts: readonly Uv[]): Uv => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

/** A closed prism over a convex plan, from height v0 to v1. */
function prism(c: PanelCtx, slot: string, plan: readonly Uv[], v0: number, v1: number) {
  const part = c.part(), P = (p: Uv, v: number) => c.P(p[0], v, p[1]) as V3, m = mid(plan), up = minus(P(m, 1), P(m, 0)), down = minus(P(m, 0), P(m, 1));
  for (let k = 1; k + 1 < plan.length; k++) {
    c.mesh.tri(slot, P(plan[0], v1), P(plan[k], v1), P(plan[k + 1], v1), part, up);
    c.mesh.tri(slot, P(plan[0], v0), P(plan[k], v0), P(plan[k + 1], v0), part, down);
  }
  plan.forEach((a, k) => { const b = plan[(k + 1) % plan.length]; c.mesh.quad(slot, P(a, v0), P(b, v0), P(b, v1), P(a, v1), part, minus(P(mid([a, b]), v0), P(m, v0))); });
}

/** A closed curved sheet between an outer and an inner line of the same number of points. */
function sheet(c: PanelCtx, slot: string, outer: readonly Uv[], inner: readonly Uv[], v0: number, v1: number) {
  const part = c.part(), P = (p: Uv, v: number) => c.P(p[0], v, p[1]) as V3, last = outer.length - 1;
  for (let k = 0; k < last; k++) {
    const [a, b, d, e] = [outer[k], outer[k + 1], inner[k], inner[k + 1]], out = minus(P(mid([a, b]), v0), P(mid([d, e]), v0)), up = minus(P(a, v1), P(a, v0));
    c.mesh.quad(slot, P(a, v0), P(b, v0), P(b, v1), P(a, v1), part, out);
    c.mesh.quad(slot, P(d, v0), P(e, v0), P(e, v1), P(d, v1), part, [-out[0], -out[1], -out[2]]);
    c.mesh.quad(slot, P(a, v1), P(b, v1), P(e, v1), P(d, v1), part, up);
    c.mesh.quad(slot, P(a, v0), P(b, v0), P(e, v0), P(d, v0), part, [-up[0], -up[1], -up[2]]);
  }
  for (const [k, n] of [[0, 1], [last, last - 1]]) c.mesh.quad(slot, P(outer[k], v0), P(inner[k], v0), P(inner[k], v1), P(outer[k], v1), part, minus(P(outer[k], v0), P(outer[n], v0)));
}

/** Draw the stack beside or on the group's main panel; returns the balconies drawn. */
export function drawBowBalconies(c: PanelCtx, levels: readonly number[], f: BowBalconyFit): number {
  const p = c.p, B = BOW_BALCONY, W = p.uMax - p.uMin, uc = p.uMin + f.at * W, h = f.w * W / 2;
  const storeyM = levels.length > 2 ? levels[2] - levels[1] : 3, out = f.deep * storeyM, back = f.back * storeyM;
  const floors = f.storeys.map(s => levels[s]).filter((v): v is number => v !== undefined);
  if (!floors.length) return 0;
  const arc = bowArc(uc, h, out), inner = bowArc(uc, h - B.railT, out - B.railT), slab = (v0: number, v1: number, grow = 0) => {
    prism(c, f.slot, grow ? bowArc(uc, h + grow, out + grow) : arc, v0, v1);
    // the part of the floor inside the recess, a little narrower than the bow so its sides stay clear of the walls
    if (back > 0.1) prism(c, f.slot, [[uc - h * 0.8, B.wallGapM], [uc + h * 0.8, B.wallGapM], [uc + h * 0.8, -back], [uc - h * 0.8, -back]], v0, v1);
  };
  for (const v of floors) { slab(v - B.slabM, v); sheet(c, f.railSlot, arc, inner, v, v + B.railM); }
  if (f.skirt > 0) sheet(c, f.wallSlot, arc, bowArc(uc, h - B.skirtT, out - B.skirtT), floors[0] - B.slabM - f.skirt * storeyM, floors[0] - B.slabM);
  const roofM = floors[floors.length - 1] + storeyM;
  if (f.roof) slab(roofM - B.slabM, roofM, B.roofOverM);
  if (f.post) {
    const t = B.postM / 2, d = out * 0.7, tops = [...floors.slice(1), ...(f.roof ? [roofM] : [])];
    tops.forEach((v, k) => prism(c, f.slot, [[uc - t, d - t], [uc + t, d - t], [uc + t, d + t], [uc - t, d + t]], floors[k], v - B.slabM));
  }
  return floors.length;
}
