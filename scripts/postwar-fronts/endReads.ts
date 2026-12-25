/** From the detector's boxes on a straightened end-wall photo to openings the game can draw (end-wall-reads.ts). */
import type { EndOpening } from '../../src/canalRecall/postwarKit/endWalls.ts';

/** Class (w window, d door), sureness, left, top, right, bottom in pixels of the crop. */
export type FoundBox = [string, number, number, number, number, number];
export type WallPhoto = { id: string; lenM: number; topM: number; ppm: number; w: number; h: number; foliage: number; distM: number };

/** Sureness from which a box counts; a weaker one only makes a wall without any others unsure. */
const SURE = 0.3, HINT = 0.1;
/** Greenery over more than this share of the photo hides windows; a blank wall must be seen better. */
const HIDDEN = 0.3, HIDDEN_BLANK = 0.12;
/** From further off (m) the photo is too coarse to call a wall blank. */
const BLANK_FROM_M = 22;

const median = (v: number[]) => { const s = [...v].sort((p, q) => p - q); return s[s.length >> 1]; };
const area = (o: EndOpening) => (o.a1 - o.a0) * (o.headM - o.sillM);
const shared = (p: EndOpening, q: EndOpening) => Math.max(0, Math.min(p.a1, q.a1) - Math.max(p.a0, q.a0)) * Math.max(0, Math.min(p.headM, q.headM) - Math.max(p.sillM, q.sillM));

/** The wall's openings, bottom left first; [] for a wall plainly seen without any; a reason when the photo does not settle it. */
export function cleanOpenings(photo: WallPhoto, boxes: readonly FoundBox[]): EndOpening[] | string {
  const { lenM, topM, ppm, w, h } = photo, z = (y: number) => (h - y) / ppm;
  if (photo.foliage > HIDDEN) return 'greenery';
  let hint = false;
  const good: EndOpening[] = [];
  for (const [kind, sure, x0, y0, x1, y1] of [...boxes].sort((p, q) => q[1] - p[1])) {
    const o: EndOpening = { a0: x0 / ppm, a1: x1 / ppm, sillM: z(y1), headM: z(y0), ...(kind === 'd' ? { door: true as const } : {}) };
    const wide = o.a1 - o.a0, high = o.headM - o.sillM;
    // Cut by the edge of the picture: it belongs to the house or the sky beside the wall.
    if (x0 <= 2 || x1 >= w - 2 || o.headM > topM - 0.05) continue;
    // Smaller than a window or larger than any: a vent, a sign, or a whole front taken for one.
    if (wide < 0.35 || high < 0.35 || wide > 5 || high > 3.6 || wide * high > 11 || wide > 0.8 * lenM) continue;
    if (kind === 'd' && (o.sillM > 0.9 || high < 1.7 || wide > 2.6)) { if (o.sillM > 0.9) delete o.door; else continue; }
    // A cupboard, a cat door or a nesting box near the ground.
    if (!o.door && (o.headM < 1 || (o.headM < 1.7 && wide < 0.8 && high < 0.9))) continue;
    // The detector calls many glazed doors a window: one that stands on the pavement, as tall and wide as a door, is one.
    if (!o.door && o.sillM < 0.45 && high >= 1.8 && high <= 2.9 && wide >= 0.7 && wide <= 1.7) o.door = true;
    if (sure < SURE) { if (sure >= HINT) hint = true; continue; }
    if (good.some(g => shared(g, o) > 0.3 * Math.min(area(g), area(o)))) continue;
    good.push(o);
  }
  if (!good.length) return photo.foliage > HIDDEN_BLANK ? 'greenery' : photo.distM > BLANK_FROM_M ? 'too far' : hint ? 'a faint window' : [];
  return separate(fillColumns(align(good))).sort((p, q) => p.sillM - q.sillM || p.a0 - q.a0);
}

/** Boxes of one column share their left and right, boxes of one row their foot and head: the medians. */
function align(list: readonly EndOpening[]): EndOpening[] {
  const near = (p: number, q: number) => Math.abs(p - q) < 0.3;
  return list.map(o => {
    if (o.door) return { ...o, sillM: 0 };
    const windows = list.filter(q => !q.door), column = windows.filter(q => near(q.a0, o.a0) && near(q.a1, o.a1)), row = windows.filter(q => near(q.sillM, o.sillM) && near(q.headM, o.headM));
    return { ...o, a0: median(column.map(q => q.a0)), a1: median(column.map(q => q.a1)), sillM: median(row.map(q => q.sillM)), headM: median(row.map(q => q.headM)) };
  });
}

/** A storey the detector missed inside a regular column of windows gets the column's window. */
function fillColumns(list: readonly EndOpening[]): EndOpening[] {
  const out = [...list];
  const columns = new Map<number, EndOpening[]>();
  for (const o of list) if (!o.door) columns.set(o.a0, [...(columns.get(o.a0) ?? []), o]);
  for (const column of columns.values()) {
    const c = column.sort((p, q) => p.sillM - q.sillM), steps = c.slice(1).map((o, i) => o.sillM - c[i].sillM), pitch = Math.min(...steps);
    if (c.length < 3 || pitch < 2.4 || pitch > 3.4) continue;
    steps.forEach((step, i) => {
      if (Math.abs(step - 2 * pitch) > 0.3) return;
      const made = { ...c[i], sillM: c[i].sillM + step / 2, headM: c[i].headM + step / 2 };
      if (!out.some(q => shared(q, made) > 0)) out.push(made);
    });
  }
  return out;
}

/** No two openings may overlap: the smaller of a pair that still does gives way by its overlap, or goes when little is left. */
function separate(list: EndOpening[]): EndOpening[] {
  const out: EndOpening[] = [];
  for (let o of [...list].sort((p, q) => area(q) - area(p))) {
    for (const g of out) {
      const dx = Math.min(g.a1, o.a1) - Math.max(g.a0, o.a0), dz = Math.min(g.headM, o.headM) - Math.max(g.sillM, o.sillM);
      if (dx <= 0 || dz <= 0) continue;
      if (dx < dz) o = o.a0 < g.a0 ? { ...o, a1: g.a0 } : { ...o, a0: g.a1 };
      else o = o.sillM < g.sillM ? { ...o, headM: g.sillM } : { ...o, sillM: g.headM };
    }
    if (o.a1 - o.a0 >= 0.3 && o.headM - o.sillM >= 0.3) out.push(o);
  }
  return out;
}
