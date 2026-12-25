/**
 * Openings read off a street photo, and where they stand on a model's wall (citywide blank-wall pass, 2026-12-22). Shared by the landmark build
 * (scripts/landmarks/wall-windows.ts) and the shop-street blocks (blockFace/photoOpenings.ts). Every opening is set on the surface a ray from the
 * street really hits; one that would hang over an edge, bridge a step or land on an opening that is already there is left out and counted.
 */
import * as T from 'three';

export type WallRow = {
  /** Metres above the model's foot to the bottom of the opening, its height, width, and how many stand in the row. */
  sill: number; h: number; w: number; n: number;
  /** window (default), arch (round head), round (a porthole), door, shop (large panes), band (a strip of panes without a cross bar), board (a flat panel: a shop's
   *  fascia, a stone foot; give its `fill`). */
  kind?: 'window' | 'arch' | 'round' | 'door' | 'shop' | 'band' | 'board';
  /** Palette name (a block face: #rrggbb) of the leaf or pane when it is not the wall's (a pale garage door). */
  fill?: string;
  /** Repeat the row upwards: this many storeys, this far apart. */
  storeys?: number; storey?: number;
  /** Places the row leaves empty, counted from the bottom left (a stair, a downpipe, a step in the model's wall). */
  omit?: number[];
  /** The part of the wall the row fills, 0-1 from the left as seen from the street (default all of it). */
  from?: number; to?: number;
  /** Measured places instead of an even row: the centre of each opening, metres from the wall's middle, right positive as seen from the
   *  street (what a photo flattened onto the wall shows). `n` is then their count. */
  at?: number[];
  /** Metres further out than the wall at its middle: past a plinth, or clear of a panel a few centimetres in front. */
  proud?: number;
  /** Brick jambs, head and sill of this width (m) in the wall's palette colour `surround.c`, standing 16 cm out so the glass lies back in them. */
  surround?: {w: number; c: string};
};
export type WindowWall = {at: [number, number]; bearing: number; width: number; photo: string; date?: string; note?: string; frame?: string; pane?: string;
  /** Palette name of the wall when the builder painted it in a glazing colour (De Bazel's dark stone foot is `dark`). */
  base?: string; rows: WallRow[]};

const KINDS = ['window', 'arch', 'round', 'door', 'shop', 'band', 'board'];
/** What is wrong with a list of photo-read walls, each problem starting with its place in the list. */
export function windowWallProblems(walls: unknown): string[] {
  if (!Array.isArray(walls) || !walls.length) return [': a non-empty list of walls'];
  const out: string[] = [], num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && v >= lo && v <= hi;
  walls.forEach((w: WindowWall, i) => {
    if (!(Array.isArray(w?.at) && num(w.at[0], 4, 6) && num(w.at[1], 52, 53))) out.push(`[${i}].at: [lng, lat]`);
    if (!num(w?.bearing, 0, 360)) out.push(`[${i}].bearing: 0..360`);
    if (!num(w?.width, 1, 400)) out.push(`[${i}].width: metres`);
    if (typeof w?.photo !== 'string' || !w.photo) out.push(`[${i}].photo: the panorama id the openings were read from`);
    if (!Array.isArray(w?.rows) || !w.rows.length) { out.push(`[${i}].rows: at least one row`); return; }
    w.rows.forEach((r, j) => {
      if (!(num(r.sill, 0, 100) && num(r.h, 0.2, 20) && num(r.w, 0.2, 20) && num(r.n, 1, 200) && Number.isInteger(r.n))) out.push(`[${i}].rows[${j}]: sill, h, w in metres and a whole n`);
      if (r.at !== undefined && !(Array.isArray(r.at) && r.at.length === r.n && r.at.every(u => num(u, -200, 200)))) out.push(`[${i}].rows[${j}].at: n centres in metres from the wall's middle`);
      if (r.kind !== undefined && !KINDS.includes(r.kind)) out.push(`[${i}].rows[${j}].kind: ${KINDS.join(', ')}`);
    });
  });
  return out;
}

const OPENING = /^(glass|dark|door|frame|greyframe)/, KY = 110_574, OUT_M = 9, IN_M = 9, UNEVEN_M = 0.1;
const NUDGES = [[0, 0], [0, 0.25], [0, -0.25], [0.35, 0], [-0.35, 0], [0, 0.5], [0, -0.5], [0.7, 0], [-0.7, 0]] as const;

type Hit = {d: number; colour: string};
/** Nearest surface along `dir` from `o` among flat triangle data. */
export function cast(tris: Float32Array, colours: string[], o: T.Vector3, dir: T.Vector3, far: number): Hit | null {
  let best: Hit | null = null, max = far;
  for (let i = 0, t = 0; i < tris.length; i += 9, t++) {
    const ax = tris[i], ay = tris[i + 1], az = tris[i + 2], e1x = tris[i + 3] - ax, e1y = tris[i + 4] - ay, e1z = tris[i + 5] - az, e2x = tris[i + 6] - ax, e2y = tris[i + 7] - ay, e2z = tris[i + 8] - az;
    const px = dir.y * e2z - dir.z * e2y, py = dir.z * e2x - dir.x * e2z, pz = dir.x * e2y - dir.y * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-9) continue;
    const sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = (sx * px + sy * py + sz * pz) / det;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dir.x * qx + dir.y * qy + dir.z * qz) / det;
    if (v < -1e-6 || u + v > 1 + 1e-6) continue;
    const d = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (d > 0 && d < max) { max = d; best = {d, colour: colours[t]}; }
  }
  return best;
}

/** Metres from one opening of a row to the next (the smallest gap of measured places), Infinity for a single one: what its frame may fill. */
export function rowPitch(row: WallRow, width: number): number {
  if (row.n < 2) return Infinity;
  if (!row.at) return ((row.to ?? 1) - (row.from ?? 0)) * width / row.n;
  const at = [...row.at].sort((a, b) => a - b);
  return Math.min(...at.slice(1).map((u, i) => u - at[i]));
}

/** Row -> centre positions along the wall (metres from its middle, left negative as seen from the street) and heights. */
export function rowOpenings(row: WallRow, width: number): {u: number; y: number}[] {
  const a = (row.from ?? 0) * width - width / 2, b = (row.to ?? 1) * width - width / 2, out: {u: number; y: number}[] = [];
  for (let s = 0; s < (row.storeys ?? 1); s++) for (let i = 0; i < row.n; i++) out.push({u: row.at?.[i] ?? a + (b - a) * (i + 0.5) / row.n, y: row.sill + s * (row.storey ?? 3)});
  return out;
}

export type SeatFrame = {
  /** World east/south metres round the anchor -> the model's x, z. */
  toLocal: (east: number, south: number) => [number, number];
  /** The anchor (lng, lat), the model's scale (metres per unit) and the point its frame turns round. */
  anchor: readonly number[]; k: number; c: readonly number[];
  /** How far outside and inside the given wall point a surface may stand (m, default 9 and 9). */
  outM?: number; inM?: number;
  /** How far the surface may leave the opening's plane (m, default 0.1). */
  unevenM?: number;
};
export type Seat = {wall: number; row: number; nth: number; /** Opening frame (x along the wall, y up from the sill, z out) -> model. */ matrix: T.Matrix4; flip: boolean; centre: number[]};

/** Where each opening of `walls` stands on the surface behind it, and why the others cannot stand. */
export function seatOpenings(walls: readonly WindowWall[], tris: Float32Array, colours: string[], f: SeatFrame): {seats: Seat[]; skipped: Record<string, number>} {
  const {toLocal, anchor, k, c} = f, OUT = f.outM ?? OUT_M, IN = f.inM ?? IN_M, kx = 111_320 * Math.cos(anchor[1] * Math.PI / 180);
  const seats: Seat[] = [], skipped: Record<string, number> = {}, skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  for (const wall of walls) {
    const b = wall.bearing * Math.PI / 180, [cx, cz] = toLocal((wall.at[0] - anchor[0]) * kx, (anchor[1] - wall.at[1]) * KY);
    const vec = (e: number, s: number) => { const [x, z] = toLocal(e, s); return new T.Vector3(x, 0, z).normalize(); };
    // out: away from the wall; right: to the right as seen from the street.
    const out = vec(Math.sin(b), -Math.cos(b)), right = vec(-Math.cos(b), -Math.sin(b)), inward = out.clone().negate();
    for (const row of wall.rows) for (const [nth, at] of rowOpenings(row, wall.width).entries()) {
      if (row.omit?.includes(nth)) continue;
      const hw = row.w / 2 + 0.1;
      /** The wall behind an opening placed at (u, y), or why it cannot stand there. */
      const seat = (u: number, y: number): {mid: Hit; slope: number} | string => {
        const probe = (du: number, dy: number) => cast(tris, colours, new T.Vector3(cx + c[0], c[1] + (y + dy) / k, cz + c[2]).addScaledVector(right, (u + du) / k).addScaledVector(out, OUT / k), inward, (OUT + IN) / k);
        const mid = probe(0, row.h / 2), l = probe(-hw, row.h / 2), q = probe(hw, row.h / 2);
        if (!mid || !l || !q) return 'over an edge';
        const slope = (q.d - l.d) / (2 * hw / k), flatAt = (du: number) => mid.d + slope * du / k, ends = [-hw, 0, hw].flatMap(du => [0.02, row.h + 0.1].map(dy => ({du, hit: probe(du, dy)})));
        if (ends.some(e => !e.hit)) return 'over an edge';
        if ([mid, l, q, ...ends.map(e => e.hit!)].some(h => h.colour !== wall.base && OPENING.test(h.colour))) return 'already an opening';
        return Math.abs(slope) > 1.2 || [{du: -hw, hit: l}, {du: hw, hit: q}, ...ends].some(e => Math.abs(e.hit!.d - flatAt(e.du)) > (f.unevenM ?? UNEVEN_M) / k) ? 'uneven wall' : {mid, slope};
      };
      // A band course or a pilaster in the way: the opening moves aside by up to NUDGES before it is given up.
      let found: {mid: Hit; slope: number} | string = '', u = at.u, y = at.y;
      for (const [du, dy] of NUDGES) { const s = seat(at.u + du, at.y + dy); if (typeof s !== 'string') { found = s; u = at.u + du; y = at.y + dy; break; } found ||= s; }
      if (typeof found === 'string') { skip(found); continue; }
      const {mid, slope} = found;
      const X = right.clone().addScaledVector(inward, slope).normalize(), Z = new T.Vector3().crossVectors(X, new T.Vector3(0, 1, 0)).normalize();
      if (Z.dot(out) < 0) Z.negate();
      const foot = new T.Vector3(cx + c[0], c[1] + y / k, cz + c[2]).addScaledVector(right, u / k).addScaledVector(out, (OUT + (row.proud ?? 0)) / k).addScaledVector(inward, mid.d);
      const m = new T.Matrix4().makeBasis(X.multiplyScalar(1 / k), new T.Vector3(0, 1 / k, 0), Z.multiplyScalar(1 / k)).setPosition(foot), flip = m.determinant() < 0;
      seats.push({wall: walls.indexOf(wall), row: wall.rows.indexOf(row), nth, matrix: m, flip, centre: [foot.x, foot.y + row.h / 2 / k, foot.z]});
    }
  }
  return {seats, skipped};
}
