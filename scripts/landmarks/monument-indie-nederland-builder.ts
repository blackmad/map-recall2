import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './monument-indie-nederland-footprints.json';

/**
 * MONUMENT INDIË-NEDERLAND, Olympiaplein / Apollolaan (BAG pand 0363100012186954, 1930; the quay pand 0363100012570748,
 * 1932; G. Friedhoff and Frits van Hall, 1935; until 2004 the Van Heutsz monument). A twin 18.7 m dark brick column
 * ("gedenkzuil") crowned by a light metal "stralenboog" (a ring arch with rays), a light stone pedestal in front with a
 * standing woman holding a law scroll flanked by two small lions ("Mien met de hondjes"), a long low brick wall pierced by
 * round arches either side that curls back at both ends, a U-shaped pond in front, and on the canal side two brick
 * pavilions under sweeping "shark-fin" tiled roofs at the ends of the quay (nl.wikipedia, CC BY-SA 4.0; the crops).
 *
 * Measured from the PDOK orthophoto (CC BY 4.0, 12 px/m) and the Gemeente Amsterdam panoramas (CC BY 4.0): the column pair
 * centre C, the wall axis U (bearing 68 deg) and the normal V towards the pond and the Apollolaan (bearing 338 deg). Heights
 * from the 3DBAG roof (20.4 m NAP over 1.1 m ground: the column tops at ~18.7-19.2 m) and the 2025 frontal panorama
 * (recording w04-337: the ring rises ~3 m and the rays ~5 m over the column tops, the pedestal ~3.6-4 m); the wall ~4 m to its coping from the camera-matched review sheet.
 * Native frame: x east, z south, origin at the BAG ring's vertex average.
 */
type Src = {nativeRings: number[][][]};
const src = source as unknown as Src;
type Colour = Parameters<BuildingTools['add']>[1];

export const C: [number, number] = [-0.4, -1.0];
export const U: [number, number] = [0.927, -0.375];
export const V: [number, number] = [-0.375, -0.927];
export const ANGLE = Math.atan2(-U[1], U[0]);
export const DIM = {
  column: {h: 18.7, w: 1.0, d: 2.6, centre: 1.5},
  wall: {h: 4.0, thick: 0.9, half: 44, solid: 12.3, curlR: 2.5, ret: 3.0},
  arch: {w: 3.4, spring: 1.5, first: 13.8, pitch: 4.6, n: 6},
  crown: {rIn: 1.3, rOut: 1.55, cy: 19.95, ray: 3.65, rays: 11},
  pedestal: {w: 2.75, v0: 1.0, v1: 3.2, h: 3.6},
  pond: {u0: -7.6, u1: 7.0, v0: 3.9, v1: 14.2, kerb: 0.4},
};
/** Arch centres along the wall, symmetric about the columns. */
export const ARCHES = Array.from({length: DIM.arch.n}, (_, k) => DIM.arch.first + DIM.arch.pitch * k).flatMap(u => [-u, u]).sort((a, b) => a - b);

const P = (u: number, v: number): [number, number] => [C[0] + u * U[0] + v * V[0], C[1] + u * U[1] + v * V[1]];

export function buildMonumentIndieNederland(_w: number, _d: number, b: BuildingTools) {
  /** A box in the monument frame: centre (u, v), width along U, depth along V. */
  const boxUV = (u: number, v: number, y: number, lu: number, h: number, lv: number, c: Colour) => {
    const [x, z] = P(u, v);
    b.box(x, y, z, lu, h, lv, c, ANGLE);
  };
  /** A box between two (u, v) points, `thick` across. */
  const boxSeg = (a: [number, number], e: [number, number], y: number, h: number, thick: number, c: Colour, over = 0) => {
    const [ax, az] = P(...a), [ex, ez] = P(...e), dx = ex - ax, dz = ez - az, len = Math.hypot(dx, dz);
    b.box((ax + ex) / 2, y, (az + ez) / 2, len + over, h, thick, c, Math.atan2(-dz, dx));
  };
  /** A prism whose (u, y) outline is extruded `depth` along V, centred at v. */
  const uyPrism = (pts: [number, number][], v: number, depth: number, c: Colour, holes: [number, number][][] = []) => {
    const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    for (const h of holes) s.holes.push(new T.Path(h.map(([x, y]) => new T.Vector2(x, y))));
    const g = new T.ExtrudeGeometry(s, {depth, bevelEnabled: false, curveSegments: 12});
    g.translate(0, 0, -depth / 2 - v); // local z is -V
    b.add(g, c, C[0], 0, C[1], ANGLE);
  };
  /** A flat (u, v) outline extruded from y0 to y1. */
  const uvSlab = (pts: [number, number][], y0: number, y1: number, c: Colour, holes: [number, number][][] = []) => {
    const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    for (const h of holes) s.holes.push(new T.Path(h.map(([x, y]) => new T.Vector2(x, y))));
    const g = new T.ExtrudeGeometry(s, {depth: y1 - y0, bevelEnabled: false, curveSegments: 16});
    g.rotateX(-Math.PI / 2); // shape y -> -z (= +v), extrusion -> +y
    g.translate(0, y0, 0);
    b.add(g, c, C[0], 0, C[1], ANGLE);
  };

  columns();
  crown();
  pedestal();
  arcade();
  pond();
  quay();

  function columns() {
    const {h, w, d, centre} = DIM.column;
    for (const s of [-1, 1]) boxUV(s * centre, 0, 0, w, h, d, 'ochre');
    // light stone blocks flank the column foot where the wall meets it, standing a little over the coping
    // (review sheet: w01-247 2022 right of the column, TMX...001705 2020 left of it)
    for (const s of [-1, 1]) {
      boxUV(s * 2.6, 0, 0, 1.3, 4.3, 2.0, 'stone');
      boxUV(s * 2.6, 0, 4.3, 1.42, 0.14, 2.12, 'stone');
    }
  }

  function crown() {
    const {rIn, rOut, cy, ray, rays} = DIM.crown, base = DIM.column.h, seg = 20;
    // the ring arch: two legs off the column tops into a semicircular band
    const outer: [number, number][] = [[-rOut, base - 0.1]], inner: [number, number][] = [];
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI - Math.PI * i / seg;
      outer.push([rOut * Math.cos(a), cy + rOut * Math.sin(a)]);
      inner.push([rIn * Math.cos(a), cy + rIn * Math.sin(a)]);
    }
    outer.push([rOut, base - 0.1], [rIn, base - 0.1]);
    const band = [...outer, ...inner.reverse(), [-rIn, base - 0.1] as [number, number]];
    uyPrism(band, 0, 0.3, 'concrete');
    // the rays fanning out from the ring
    for (let k = 0; k < rays; k++) {
      const a = Math.PI * (k + 0.5) / rays, ca = Math.cos(a), sa = Math.sin(a), hw = 0.06, r0 = rOut - 0.05;
      const r1 = k % 2 ? ray * 0.82 : ray;
      const px = -sa * hw, py = ca * hw;
      uyPrism([[r0 * ca - px, cy + r0 * sa - py], [r1 * ca, cy + r1 * sa], [r0 * ca + px, cy + r0 * sa + py]], 0, 0.12, 'concrete');
    }
  }

  function pedestal() {
    const {w, v0, v1, h} = DIM.pedestal, vm = (v0 + v1) / 2, dv = v1 - v0;
    boxUV(0, vm, 0, w + 0.5, 0.35, dv + 0.5, 'stone');
    boxUV(0, vm, 0.35, w, h - 0.6, dv, 'stone');
    boxUV(0, vm, h - 0.25, w + 0.2, 0.25, dv + 0.2, 'stone');
    // the standing woman with the law scroll (~4.8 m), simplified to a draped figure
    const top = h, [sx, sz] = P(0, vm + 0.1);
    const body = new T.CylinderGeometry(0.42, 0.62, 3.5, 10);
    b.add(body, 'greyBrick', sx, top + 1.75, sz, ANGLE);
    const chest = new T.CylinderGeometry(0.36, 0.44, 0.75, 10);
    b.add(chest, 'greyBrick', sx, top + 3.85, sz, ANGLE);
    const head = new T.SphereGeometry(0.27, 10, 8);
    b.add(head, 'greyBrick', sx, top + 4.5, sz, ANGLE);
    boxUV(0.05, vm + 0.55, top + 3.0, 0.9, 0.22, 0.3, 'greyBrick'); // the scroll held before her
    // the two small lions at her feet
    for (const s of [-1, 1]) {
      boxUV(s * 0.95, vm + 0.2, top, 0.42, 0.62, 0.95, 'greyBrick');
      boxUV(s * 0.95, vm + 0.62, top + 0.5, 0.36, 0.42, 0.34, 'greyBrick');
    }
  }

  function arcade() {
    const {h, thick, half, solid, curlR, ret} = DIM.wall, {w, spring} = DIM.arch, seg = 10;
    // the long wall, round arches cut through to the ground
    const out: [number, number][] = [[-half, 0]];
    for (const c of ARCHES) {
      const a = c - w / 2, e = c + w / 2, r = w / 2;
      out.push([a, 0], [a, spring]);
      for (let i = 1; i < seg; i++) {
        const t = Math.PI - Math.PI * i / seg;
        out.push([c + r * Math.cos(t), spring + r * Math.sin(t)]);
      }
      out.push([e, spring], [e, 0]);
    }
    out.push([half, 0], [half, h], [-half, h]);
    // the column pair stands in the wall: leave their footprint out of the solid middle
    void solid;
    uyPrism(out, 0, thick, 'brick');
    boxUV(0, 0, h, 2 * half + 0.04, 0.12, thick + 0.1, 'dark'); // coping
    // the ends curl back towards the pond (orthophoto) and return, with a stone bench inside each curl
    for (const s of [-1, 1]) {
      let prev: [number, number] = [s * half, 0];
      for (let i = 1; i <= 8; i++) {
        const a = Math.PI * i / 8;
        const p: [number, number] = [s * (half + curlR * Math.sin(a)), curlR - curlR * Math.cos(a)];
        boxSeg(prev, p, 0, h, thick, 'brick', 0.32);
        boxSeg(prev, p, h, 0.12, thick + 0.1, 'dark', 0.36);
        prev = p;
      }
      const end: [number, number] = [s * (half - ret), 2 * curlR];
      boxSeg(prev, end, 0, h, thick, 'brick');
      boxSeg(prev, end, h, 0.12, thick + 0.1, 'dark', 0.1);
      boxUV(s * (half + 0.6), curlR, 0, 0.5, 0.48, 1.8, 'stone');
    }
    // the low brick planter walls in front of the arcade on the lawn side (w01-247)
    for (const s of [-1, 1]) boxUV(s * 23, -2.9, 0, 28, 0.72, 0.4, 'brick');
  }

  function pond() {
    const {u0, u1, v0, v1, kerb} = DIM.pond, r = (u1 - u0) / 2, uc = (u0 + u1) / 2;
    const ring = (off: number) => {
      const pts: [number, number][] = [[u0 - off, v0 - off], [u1 + off, v0 - off], [u1 + off, v1]];
      for (let i = 1; i < 24; i++) {
        const a = Math.PI * i / 24;
        pts.push([uc + (r + off) * Math.cos(a), v1 + (r + off) * Math.sin(a)]);
      }
      pts.push([u0 - off, v1]);
      return pts;
    };
    uvSlab(ring(kerb), 0, 0.4, 'stone', [ring(0).slice().reverse()]);
    uvSlab(ring(0), 0, 0.12, 'blue');
  }

  /** The quay along the Noorder Amstelkanaal (pand 570748): a brick quay wall with a hedge on top, and two pavilions. */
  function quay() {
    const q = src.nativeRings[1];
    const edge = q.slice(9, 16); // the canal-side edge, east to west
    for (let i = 0; i + 1 < edge.length; i++) {
      const [ax, az] = edge[i], [ex, ez] = edge[i + 1], dx = ex - ax, dz = ez - az, len = Math.hypot(dx, dz);
      const nx = -dz / len, nz = dx / len; // the land side
      const ang = Math.atan2(-dz, dx);
      b.box((ax + ex) / 2 + nx * 0.2, -1.8, (az + ez) / 2 + nz * 0.2, len + 0.4, 2.15, 0.4, 'brick', ang);
      b.box((ax + ex) / 2 + nx * 1.1, 0, (az + ez) / 2 + nz * 1.1, Math.max(0.5, len - 1.2), 1.0, 1.2, 'green', ang);
    }
    pavilion([50.6, -72.2], [49.0, -80.6]);
    pavilion([-87.9, -14.3], [-91.9, -20.6]);
  }

  /** A quay pavilion: a brick block from the quay up to a white fascia, under a concave tiled roof rising to a fin. */
  function pavilion(root: number[], tip: number[]) {
    const dx = tip[0] - root[0], dz = tip[1] - root[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const ang = Math.atan2(-dz, dx), at = (s: number): [number, number] => [root[0] + ux * s, root[1] + uz * s];
    const sc = len - 2.4, [cx, cz] = at(sc);
    b.box(cx, -1.8, cz, 3.6, 3.45, 2.6, 'brick', ang);
    b.box(cx, 1.5, cz, 3.9, 0.22, 2.9, 'white', ang); // the white fascia under the eave
    // the roof: low over the water, sweeping up to the fin over the land end
    const prof: [number, number][] = [[1.95, 1.7], [1.95, 2.0]];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, s = 1.95 - 3.9 * t;
      prof.push([s, 2.0 + 2.4 * Math.pow(t, 2.4)]);
    }
    prof.push([-1.95, 1.7]);
    const g = new T.ExtrudeGeometry(new T.Shape(prof.map(([x, y]) => new T.Vector2(x, y))), {depth: 3.0, bevelEnabled: false});
    g.translate(0, 0, -1.5);
    b.add(g, 'slate', cx, 0, cz, ang);
    // a small dark window under the low eave, facing the water
    const [wx, wz] = at(sc + 1.82);
    b.box(wx, 0.55, wz, 0.08, 0.7, 1.1, 'dark', ang);
    // the steps down to the quay beside the block
    for (let k = 0; k < 4; k++) {
      const [sx, sz] = at(sc - 2.3 + k * 0.32);
      b.box(sx - uz * 0.6, -1.8, sz + ux * 0.6, 0.32, 1.8 - k * 0.42, 1.0, 'stone', ang);
    }
  }
}
