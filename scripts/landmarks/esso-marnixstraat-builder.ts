/**
 * The Esso petrol station on the Marnixstraat (Marnixstraat 250, in front of the Europarking garage) and the pavilion it
 * shares a building with (BAG 0363100012185421, 1972): the Esso shop at the north end, a piano showroom in the rest, and
 * the garage's stair tower standing through its roof with bridges to the parking decks.
 *
 * What a rider recognises, in order: the 33 x 11 m flat canopy with its red and white fascia and red ESSO at both street
 * corners; seven pumps in two rows under it; the shop's red band; the glazed stair tower with the hanging Q-Park board.
 *
 * Every size was read off street panoramas against the BGT and BAG outlines (esso-marnixstraat-plan.json lists them).
 * The canopy and the pavilion each get a local frame: `s` runs along the street from the shop corner, `i` runs inward from
 * the street face, and `y` is up. Station s runs north, pavilion s runs south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {raisedLettering} from './ornament-kit';
import plan from './esso-marnixstraat-plan.json';

type Col = Parameters<BuildingTools['add']>[1];
type V = [number, number];

const CANOPY = {length: 32.82, depth: 10.93, soffit: 4.45, lip: 4.66, white: 5.0, red: 5.6, top: 5.66};
const COLUMNS = [2.5, 12.15, 21.8, 31.4];
/** Pump centres along the canopy; the garage side has one more, beside the shop. */
const STREET_PUMPS = [7.2, 17.0, 27.05], GARAGE_PUMPS = [-0.4, 7.2, 17.0, 26.6];
const STREET_ROW = 1.7, GARAGE_ROW = 9.4;
const PAVILION = {length: 37.87, depth: 8.3, red: 2.83, redTop: 3.67, parapet: 4.95, upper: 6.95, roof: 7.62};
/** Steel columns: every 4.44 m, from the ground to the roof slab. */
const BAYS = Array.from({length: 8}, (_, k) => 2.5 + 4.44 * k);
/** The garage's parapet bands (europarking-marnixstraat-builder BLOCK_BANDS): its ground is 0.35 m under the forecourt. */
const DECK_BANDS = [[4.65, 6.40], [7.72, 9.00], [10.32, 11.60], [12.92, 14.20], [15.52, 16.80], [18.12, 19.40], [20.72, 22.0]].map(([a, b]) => [a - 0.35, b - 0.35]);

/**
 * How far the forecourt stands over the model's base. The paving climbs 0.4 m along the canopy towards the Bloemgracht
 * side and 0.1 m from the garage to the street (relief at 18 points under the canopy, fitted to 4 cm), so pumps that all
 * stood at one height would sink into it.
 */
const forecourt = (s: number, i: number) => -0.03 + 0.0122 * s - 0.0117 * (i - 5.5);
/** The roof is level; it takes the forecourt's middle height. */
const ROOF_LIFT = forecourt(CANOPY.length / 2, 5.5);

/** A right-angled local frame on one street face, `lift` metres over the model's base. */
function frame(b: BuildingTools, a: V, c: V) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: V = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  return (inward: 1 | -1, lift = 0) => {
    const n: V = [-t[1] * inward, t[0] * inward];                                   // inward normal
    const at = (s: number, i: number): V => [a[0] + t[0] * s + n[0] * i, a[1] + t[1] * s + n[1] * i];
    const angle = Math.atan2(-t[1], t[0]);
    const yaw = {out: Math.atan2(-n[0], -n[1]), in: Math.atan2(n[0], n[1]), back: Math.atan2(-t[0], -t[1]), on: Math.atan2(t[0], t[1])};
    return {
      at, yaw,
      box(s0: number, s1: number, i0: number, i1: number, y0: number, y1: number, col: Col) {
        const p = at((s0 + s1) / 2, (i0 + i1) / 2);
        b.box(p[0], y0 + lift, p[1], s1 - s0, y1 - y0, i1 - i0, col, angle);
      },
      /** A solid swept along s from a closed (i, y) section. */
      sweep(s0: number, s1: number, section: V[], col: Col) {
        const out: number[] = [], P = (s: number, [i, y]: V) => { const p = at(s, i); return new T.Vector3(p[0], y + lift, p[1]); };
        const tri = (p: T.Vector3, q: T.Vector3, r: T.Vector3, away: T.Vector3) => {
          const normal = q.clone().sub(p).cross(r.clone().sub(p));
          for (const v of normal.dot(p.clone().sub(away)) > 0 ? [p, q, r] : [p, r, q]) out.push(v.x, v.y, v.z);
        };
        const mid: V = [section.reduce((m, p) => m + p[0], 0) / section.length, section.reduce((m, p) => m + p[1], 0) / section.length];
        const centre = P((s0 + s1) / 2, mid);
        section.forEach((p, k) => {
          const q = section[(k + 1) % section.length];
          tri(P(s0, p), P(s0, q), P(s1, q), centre); tri(P(s0, p), P(s1, q), P(s1, p), centre);
          if (k && k + 1 < section.length) for (const s of [s0, s1]) tri(P(s, section[0]), P(s, p), P(s, q), centre);
        });
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.computeVertexNormals();
        b.add(g, col);
      },
      text(text: string, s: number, i: number, y: number, heightM: number, maxWidthM: number, col: Col, facing: keyof typeof yaw, sides = false, weight = 0.16) {
        const p = at(s, i);
        b.add(raisedLettering({text, heightM, maxWidthM, depthM: 0.05, sides, weight}).geometry, col, p[0], y + lift + heightM / 2, p[1], yaw[facing]);
      },
      shape(g: T.BufferGeometry, s: number, i: number, y: number, col: Col, facing: keyof typeof yaw) {
        const p = at(s, i);
        b.add(g.index ? g.toNonIndexed() : g, col, p[0], y + lift, p[1], yaw[facing]);
      },
    };
  };
}

/** The heavy ESSO capitals: 1 unit high, stroke 0.23, drawn as solid shapes because the sign stroke font is far too thin. */
export function essoLetters(height: number, depth = 0.09): {geometry: T.BufferGeometry; width: number} {
  const w = 0.92, gap = 0.1, k = 0.23, shapes: T.Shape[] = [];
  const poly = (pts: V[], dx: number) => new T.Shape(pts.map(p => new T.Vector2(p[0] + dx, p[1])));
  shapes.push(poly([[0, 0], [0.8, 0], [0.8, k], [0.27, k], [0.27, 0.39], [0.74, 0.39], [0.74, 0.61], [0.27, 0.61], [0.27, 1 - k], [0.8, 1 - k], [0.8, 1], [0, 1]], 0));
  // S: a centre line of two half ovals, thickened by half a stroke to each side.
  const line: V[] = [];
  const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number) => { for (let j = 0; j <= n; j++) { const a = (a0 + (a1 - a0) * j / n) * Math.PI / 180; line.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } };
  arc(w / 2, 0.692, 0.32, 0.193, 15, 250, 11);
  arc(w / 2, 0.308, 0.32, 0.193, 70, -165, 11);
  const side = (sign: number) => line.map((p, j): V => {
    const a = line[Math.max(0, j - 1)], c = line[Math.min(line.length - 1, j + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [p[0] - sign * (c[1] - a[1]) / l * k / 2, p[1] + sign * (c[0] - a[0]) / l * k / 2];
  });
  const s = [...side(1), ...side(-1).reverse()];
  shapes.push(poly(s, 0.8 + gap), poly(s, 0.8 + gap * 2 + w));
  const o = new T.Shape(), ox = 0.8 + gap * 3 + w * 2 + 0.52;
  o.absellipse(ox, 0.5, 0.52, 0.52, 0, Math.PI * 2, false, 0);
  const hole = new T.Path(); hole.absellipse(ox, 0.5, 0.26, 0.29, 0, Math.PI * 2, true, 0); o.holes.push(hole);
  shapes.push(o);
  const width = (ox + 0.52) * height;
  const geometry = new T.ExtrudeGeometry(shapes, {depth: depth + 0.02, bevelEnabled: false, curveSegments: 9});
  geometry.scale(height, height, 1).translate(-width / 2, 0, -0.02);
  return {geometry, width};
}

function canopy(b: BuildingTools) {
  const [shop, north] = plan.canopyRing as V[], framed = frame(b, shop, north), f = framed(-1, ROOF_LIFT), {length: L, depth: D, soffit, lip, white, red, top} = CANOPY;
  // Soffit slab, the shadow lip under the fascia, the white band, then the red band between white end strips.
  f.box(0.1, L - 0.1, 0.1, D - 0.1, soffit, lip + 0.03, 'stone');
  f.box(0, L, 0, D, lip, white + 0.02, 'stone');
  f.box(0.06, L - 0.06, 0.06, D - 0.06, white - 0.05, top, 'stone');
  f.box(0, L, D - 0.55, D, white + 0.02, top, 'stone');                      // the garage side is plain white
  f.box(0.45, L - 0.45, 0, 0.5, white + 0.02, red, 'red');
  for (const [s0, s1, facing] of [[0, 0.5, 'back'], [L - 0.5, L, 'on']] as const) {
    f.box(s0, s1, 2.75, D - 0.55, white + 0.02, red, 'red');
    f.box(s0, s1, 0, 2.75, white + 0.02, top, 'stone');                             // the white ESSO panel at the street corner
    const e = essoLetters(0.5), edge = facing === 'back' ? 0 : L;
    f.shape(e.geometry, edge, 1.38, 4.95, 'red', facing);
  }
  for (const s of COLUMNS) for (const i of [STREET_ROW, GARAGE_ROW]) {
    f.box(s - 0.15, s + 0.15, i - 0.15, i + 0.15, -0.6, soffit + 0.05, 'stone');
    const inner = i === STREET_ROW ? 1 : -1, g = framed(-1, forecourt(s, i));
    if (s !== COLUMNS[0]) {
      // Red SYNERGY board on the shop side, red squeegee cabinet and bin on the lane side.
      f.box(s - 1.25, s - 0.12, i - 0.05, i + 0.05, 3.0, 3.42, 'red');
      f.text('SYNERGY', s - 0.68, i - 0.05, 3.13, 0.17, 0.9, 'stone', 'out');
      f.text('SYNERGY', s - 0.68, i + 0.05, 3.13, 0.17, 0.9, 'stone', 'in');
      g.box(s - 0.17, s + 0.17, i + inner * 0.23 - 0.12, i + inner * 0.23 + 0.12, 1.2, 2.25, 'red');
      g.box(s - 0.15, s + 0.15, i + inner * 0.24 - 0.13, i + inner * 0.24 + 0.13, 0.4, 0.95, 'red');
    }
  }
  for (let k = 0; k < 7; k++) for (const i of [2.7, 5.5, 8.3]) f.box(2.6 + k * 4.6, 3.05 + k * 4.6, i - 0.15, i + 0.15, soffit - 0.09, soffit + 0.05, 'concrete');
  // Concrete guards along the bus lane, either side of the third column.
  for (const s of [20.2, 23.4]) framed(-1, forecourt(s, 9.95)).box(s - 0.9, s + 0.9, 9.75, 10.15, -0.2, 0.5, 'concrete');
  // Air and water post beside the pump nearest the shop.
  framed(-1, forecourt(1.25, 9.45)).box(1.0, 1.5, 9.2, 9.7, -0.2, 1.5, 'blue');

  for (const [row, pumps] of [[STREET_ROW, STREET_PUMPS], [GARAGE_ROW, GARAGE_PUMPS]] as const) for (const s of pumps) {
    const g = framed(-1, forecourt(s, row));
    g.box(s - 1.75, s + 1.75, row - 0.55, row + 0.55, -0.4, 0.27, 'bronze');        // concrete island
    g.box(s - 0.87, s + 0.02, row - 0.32, row + 0.32, 0.22, 2.05, 'concrete');      // tall housing
    g.box(s - 0.02, s + 0.6, row - 0.27, row + 0.27, 1.68, 2.0, 'concrete');        // display head over the nozzles
    g.box(s - 0.03, s + 0.87, row - 0.36, row + 0.36, 0.22, 1.05, 'blue');          // blue skirt
    g.box(s + 0.12, s + 0.6, row - 0.08, row + 0.08, 1.02, 1.36, 'ochre');          // the advert frame on it
    for (const [i, facing] of [[row - 0.36, 'out'], [row + 0.36, 'in']] as const) g.text('SYNERGY', s + 0.42, i, 0.62, 0.14, 0.7, 'stone', facing);
    for (const side of [-1, 1]) {
      g.box(s + 0.06, s + 0.5, row + side * 0.28 - 0.04, row + side * 0.28 + 0.04, 1.75, 1.93, 'copper');        // price window
      for (const h of [-0.72, -0.5, -0.28]) g.box(s + h, s + h + 0.1, row + side * 0.36 - 0.07, row + side * 0.36 + 0.07, 0.75, 1.7, 'copper'); // hoses and nozzles
    }
  }

  // Price board on the last garage-side column, facing the traffic that turns in.
  const P = COLUMNS[3] + 0.15;
  f.box(P - 0.02, P + 0.12, 8.85, 9.95, 1.78, 2.95, 'blue');
  f.box(P + 0.08, P + 0.17, 8.85, 9.95, 2.34, 2.39, 'stone');
  for (const [name, price, y] of [['EURO', '2.209', 2.42], ['DIESEL', '1.969', 1.83]] as const) {
    f.text(name, P + 0.12, 9.15, y + 0.4, 0.09, 0.45, 'stone', 'on');
    f.text(price, P + 0.12, 9.4, y + 0.04, 0.3, 0.9, 'ochre', 'on');
  }
}

function pavilion(b: BuildingTools) {
  const [north, south] = plan.pavilionRing as V[], f = frame(b, north, south)(1), {length: L, depth: D, red, redTop, parapet, upper, roof} = PAVILION;
  const shopEnd = BAYS[2];                                                          // the Esso part ends at the third column
  // ---- ground storey: one dark core, each wall's cladding in front of it
  f.box(0.3, L - 0.3, 0.3, D - 0.3, -0.3, 3.0, 'copper');
  f.box(0, L, 0, D, 2.9, parapet, 'stone');                                         // the white panel band right round
  f.box(-0.06, shopEnd, -0.06, 0.03, red, redTop, 'red');
  f.box(-0.06, 0.03, 0, D - 0.04, red, redTop, 'red');
  // Street side, Esso part: grey panels with their poster frames and the staff door.
  f.box(0.32, shopEnd, 0.06, 0.4, -0.3, 2.86, 'copper');
  // (photo recording_2025-07-03_10-31-52_00222: no windows here, only posters, a blank panel, the door and a grille)
  const poster = (s: number, w: number, y0: number, y1: number, col: Col) => { f.box(s - w / 2, s + w / 2, 0.01, 0.08, y0, y1, 'stone'); f.box(s - w / 2 + 0.05, s + w / 2 - 0.05, -0.04, 0.05, y0 + 0.05, y1 - 0.05, col); };
  poster(0.5, 0.66, 1.2, 2.2, 'dark'); poster(1.24, 0.66, 1.2, 2.2, 'ochre');
  for (const s of [1.95, 3.25, 4.72, 6.15, 10.4]) poster(s, s < 2 ? 0.6 : 0.88, 0.98, 2.2, 'pink');
  f.box(8.4, 9.35, 0.01, 0.1, 0.98, 2.2, 'concrete');
  f.box(7.14, 8.1, 0, 0.1, -0.1, 2.35, 'slate');
  f.box(7.35, 7.85, -0.04, 0.05, 1.08, 1.76, 'ochre'); f.box(7.35, 7.85, -0.04, 0.05, 0.4, 1.04, 'pink');
  f.box(3.0, 3.5, 0.0, 0.1, 2.38, 2.74, 'concrete');
  f.box(7.92, 8.2, -0.16, -0.02, 3.18, 3.56, 'bronze');                             // the lamp on the red band
  // Showroom glazing: street side, round the south end, and one bay up the garage side.
  f.box(shopEnd, L - 0.12, 0.14, 0.35, 0.12, 2.92, 'glassShop');
  f.box(L - 0.35, L - 0.14, 0.14, D - 0.14, 0.12, 2.92, 'glassShop');
  f.box(shopEnd, L - 0.04, 0.04, 0.4, -0.3, 0.14, 'stone');
  f.box(L - 0.4, L - 0.05, 0.1, D - 0.05, -0.3, 0.14, 'stone');
  for (const s of [shopEnd + 2.2, ...BAYS.slice(3).map(c => c + 2.2), L - 0.1]) f.box(s - 0.06, s + 0.06, 0.05, 0.3, 0.1, 2.95, 'stone');
  for (const i of [2.1, 3.4, 5.9, D - 0.1]) f.box(L - 0.3, L - 0.05, i - 0.06, i + 0.06, 0.1, 2.95, 'stone');
  // The white frieze with black piano keys over the showroom windows.
  f.box(shopEnd, BAYS[6], 0.02, 0.3, 2.42, 2.93, 'stone');
  for (let s = shopEnd + 0.45, k = 0; s < BAYS[6] - 0.3; s += 0.24, k++) if (k % 7 !== 2 && k % 7 !== 6 && BAYS.every(c => Math.abs(s + 0.05 - c) > 0.25)) f.box(s, s + 0.1, -0.04, 0.1, 2.62, 2.9, 'dark');
  f.text("PIANO'S MAENE", BAYS[5] + 1.2, 0.12, 1.55, 0.2, 1.7, 'stone', 'out');
  // Striped awnings over the last two bays and the south end.
  const STRIPE = 0.24, awning = (s0: number, s1: number) => { const n = Math.round((s1 - s0) / STRIPE), w = (s1 - s0) / n;
    for (let k = 0; k < n; k++) f.sweep(s0 + k * w, s0 + (k + 1) * w, [[0.02, 3.0], [-1.45, 2.38], [-1.45, 2.2], [-1.4, 2.2], [-1.4, 2.34], [0.02, 2.94]], k % 2 ? 'red' : 'stone'); };
  awning(BAYS[6] + 0.2, BAYS[7] - 0.2); awning(BAYS[7] + 0.2, L - 0.05);
  {
    const g = frame(b, f.at(L, 0), f.at(L, D))(1), n = Math.round(D / STRIPE), w = D / n;
    for (let k = 0; k < n; k++) g.sweep(k * w, (k + 1) * w, [[0.02, 3.0], [-1.45, 2.38], [-1.45, 2.2], [-1.4, 2.2], [-1.4, 2.34], [0.02, 2.94]], k % 2 ? 'red' : 'stone');
    // The black grand piano with MAENE on the south panel.
    const lid = new T.Shape([[-0.5, 0.55], [0.55, 0.55], [0.55, 0.95], [0.2, 1.05], [-0.05, 1.35], [-0.35, 1.35], [-0.5, 1.0]].map(p => new T.Vector2(p[0], p[1])));
    g.shape(new T.ExtrudeGeometry(lid, {depth: 0.07, bevelEnabled: false}), 1.9, 0.02, 3.2, 'dark', 'out');
    g.box(1.35, 2.55, -0.05, 0.02, 3.62, 3.78, 'dark');
    for (const s of [1.45, 2.4]) g.box(s, s + 0.08, -0.05, 0.02, 3.2, 3.64, 'dark');
  }

  // North end: the Esso shop's front under its GO board.
  const F = frame(b, f.at(0, 0), f.at(0, D))(-1);                                   // s across the front from the street, i into the shop
  F.box(0.02, D - 0.42, 0.04, 0.4, 2.45, 2.88, 'stone');
  F.box(0.14, 4.35, 0.16, 0.4, 0.1, 2.5, 'glassShop');
  F.box(0.02, 4.4, 0.05, 0.4, -0.3, 0.14, 'stone');
  for (const s of [0.09, 1.2, 1.95, 2.72, 4.34]) F.box(s - 0.07, s + 0.07, 0.05, 0.3, 0.1, 2.5, 'stone');
  F.box(4.36, D - 0.42, 0.08, 0.4, -0.3, 2.5, 'stone');
  F.box(4.5, 5.35, 0.02, 0.15, -0.1, 1.9, 'slate'); F.box(4.5, 5.35, 0.03, 0.15, 1.98, 2.42, 'dark');
  F.box(5.55, 6.75, 0.03, 0.15, 1.98, 2.42, 'dark');
  F.box(6.85, 7.85, 0.0, 0.15, -0.1, 2.15, 'slate');
  F.box(0.7, 4.2, -0.2, 0, 2.93, 3.52, 'red');
  F.text('GO', 1.3, -0.2, 3.03, 0.4, 0.85, 'stone', 'out', true, 0.17);
  F.box(1.4, 1.56, -0.24, -0.18, 3.16, 3.3, 'green');
  F.text('THE FRESH WAY', 2.95, -0.2, 3.13, 0.17, 1.9, 'stone', 'out');
  for (const s of [0.75, 5.0]) { F.box(s - 0.45, s + 0.45, -1.0, -0.45, -0.1, 1.15, 'slate'); F.box(s - 0.38, s + 0.38, -1.04, -0.5, 0.3, 1.02, 'blue'); } // bottled-water racks

  // Garage side: dark tiles, the staff entrances, tiles and windows between the columns.
  f.box(0.03, 10.7, D - 0.41, D - 0.03, -0.3, 2.86, 'greyBrick');
  f.box(10.7, 15.1, D - 0.4, D - 0.08, -0.3, 2.86, 'stone');
  for (const s of [10.8, 13.9]) { f.box(s, s + 0.95, D - 0.15, D - 0.02, -0.1, 2.05, 'slate'); f.box(s + 0.14, s + 0.81, D - 0.1, D + 0.03, 0.35, 1.95, 'dark'); f.box(s + 0.06, s + 0.89, D - 0.15, D - 0.02, 2.13, 2.75, 'dark'); }
  f.box(15.1, L - 0.42, D - 0.4, D - 0.03, -0.3, 2.86, 'greyBrick');
  for (const s of [BAYS[4] + 0.4, BAYS[6] + 0.4]) { f.box(s, s + 2.2, D - 0.15, D + 0.02, 0.05, 2.7, 'stone'); f.box(s + 0.1, s + 2.1, D - 0.1, D + 0.07, 0.85, 2.6, 'glass'); f.box(s + 1.07, s + 1.13, D, D + 0.12, 0.85, 2.6, 'stone'); }
  f.box(16.6, 18.9, D - 0.1, D + 0.02, 0.95, 2.2, 'stone');                         // the bus map

  // ---- upper storey: glazed all round but for the tower corner, under a wide roof slab
  const u0 = BAYS[0], u1 = BAYS[7];
  f.box(u0, u1, 0.25, D - 0.25, parapet - 0.1, upper + 0.05, 'stone');
  const panes = (s0: number, s1: number, i0: number, i1: number, garage: boolean) => {
    const o = garage ? i1 : i0, sgn = garage ? 1 : -1, mid = (s0 + s1) / 2;
    f.box(s0, s1, Math.min(o, o + sgn * 0.08), Math.max(o, o + sgn * 0.08), parapet + 0.12, upper - 0.08, 'glass');
    for (const s of [s0 + 0.03, mid, s1 - 0.03]) f.box(s - 0.05, s + 0.05, Math.min(o - sgn * 0.02, o + sgn * 0.14), Math.max(o - sgn * 0.02, o + sgn * 0.14), parapet + 0.05, upper + 0.02, 'frame');
    for (const y of [parapet + 0.06, upper - 0.12]) f.box(s0, s1, Math.min(o - sgn * 0.02, o + sgn * 0.13), Math.max(o - sgn * 0.02, o + sgn * 0.13), y, y + 0.09, 'frame');
  };
  for (let k = 0; k < 7; k++) {
    panes(BAYS[k] + 0.18, BAYS[k + 1] - 0.18, 0.25, D - 0.25, false);
    if (k >= 3) panes(BAYS[k] + 0.18, BAYS[k + 1] - 0.18, 0.25, D - 0.25, true);
  }
  panes(13.4, BAYS[3] - 0.18, 0.25, D - 0.25, true);
  for (const [end, sgn, glazed] of [[u0, -1, 5.0], [u1, 1, 6.6]] as const) {
    const s = (a: number, c: number): [number, number] => [Math.min(end + sgn * a, end + sgn * c), Math.max(end + sgn * a, end + sgn * c)];
    f.box(...s(-0.05, 0.08), 0.5, glazed, parapet + 0.12, upper - 0.08, 'glass');
    for (const i of [0.5, 0.5 + (glazed - 0.5) / 3, 0.5 + (glazed - 0.5) * 2 / 3, glazed]) f.box(...s(-0.02, 0.14), i - 0.05, i + 0.05, parapet + 0.05, upper + 0.02, 'frame');
    for (const y of [parapet + 0.06, upper - 0.12]) f.box(...s(-0.02, 0.13), 0.5, glazed, y, y + 0.09, 'frame');
  }
  BAYS.forEach((s, k) => {
    f.box(s - 0.17, s + 0.17, -0.18, 0.32, -0.3, upper + 0.04, 'slate');
    if (k >= 3) f.box(s - 0.17, s + 0.17, D - 0.32, D + 0.18, -0.3, upper + 0.04, 'slate');
  });
  f.box(1.2, 34.9, -1.0, D + 1.0, upper, upper + 0.12, 'stone');                    // pale underside
  f.box(1.12, 34.98, -1.08, D + 1.08, upper + 0.06, roof, 'slate');

  // ---- the garage's stair tower through the roof
  const t0 = 3.35, t1 = 7.75, i0 = 4.4, i1 = 8.2, base = roof - 0.2, top = 24.75;
  f.box(t0, t1, i0, i0 + 0.32, base, top, 'stone');
  f.box(t0, t1, i1 - 0.6, i1, base, top, 'stone');
  // The street wall is blind (same photo): only the joints of its concrete panels show.
  for (const [, y] of DECK_BANDS.slice(1)) f.box(t0 + 0.02, t1 - 0.02, i0 - 0.03, i0 + 0.05, y - 0.025, y + 0.025, 'concrete');
  f.box(5.08, 5.13, i0 - 0.03, i0 + 0.05, roof + 0.02, top - 0.02, 'concrete');
  f.box(t0 + 0.22, t1 - 0.22, i0 + 0.2, i1 - 0.4, base, top - 0.35, 'glass');
  f.box(t0 + 0.05, t1 - 0.05, i0 + 0.2, i1 - 0.4, top - 0.4, top - 0.1, 'stone');
  const g0 = i0 + 0.32, g1 = i1 - 0.6;
  for (const [a, c] of [[t0 + 0.12, t0 + 0.4], [t1 - 0.4, t1 - 0.12]]) {
    for (let k = 0; k <= 3; k++) { const i = g0 + 0.04 + (g1 - g0 - 0.08) * k / 3; f.box(a, c, i - 0.04, i + 0.04, base, top - 0.3, 'dark'); }
    // Landings and the rail over each, seen through the glass.
    DECK_BANDS.slice(1).forEach(([, y]) => { const f0 = y - 1.1; f.box(a + 0.03, c - 0.03, g0 - 0.05, g1 + 0.05, f0 - 0.12, f0 + 0.12, 'concrete'); f.box(a + 0.02, c - 0.02, g0 - 0.05, g1 + 0.05, f0 + 1.0, f0 + 1.06, 'dark'); });
  }
  for (const i of [i0 + 0.1, i1 - 0.1]) f.box(t0 + 0.1, t1 - 0.1, i - 0.025, i + 0.025, top + 0.45, top + 0.5, 'copper');
  for (const s of [t0 + 0.12, (t0 + t1) / 2, t1 - 0.12]) for (const i of [i0 + 0.1, i1 - 0.1]) f.box(s - 0.025, s + 0.025, i - 0.025, i + 0.025, top - 0.05, top + 0.47, 'copper');
  // The black Q-Park board hanging off the street side.
  f.box(6.85, 7.05, 1.85, 4.1, 19.7, 22.1, 'dark');
  for (const y of [20.1, 21.6]) f.box(6.91, 6.99, 4.0, 4.5, y, y + 0.08, 'copper');
  for (const [s, facing] of [[6.85, 'back'], [7.05, 'on']] as const) { f.text('Q-PARK', s, 2.97, 21.0, 0.42, 1.8, 'stone', facing, false, 0.18); f.text('EUROPARKING', s, 2.97, 20.05, 0.16, 1.6, 'stone', facing, false, 0.12); f.box(s - 0.06, s + 0.06, 2.3, 3.6, 20.62, 20.7, 'red'); }

  // ---- bridges from the tower to the parking decks, in the garage's own bands
  const b0 = 5.86, b1 = 7.6, face = 14.45;
  f.box(b0 + 0.18, b1 - 0.18, i1 - 0.3, face - 0.12, DECK_BANDS[0][0] + 0.25, DECK_BANDS[6][1] - 0.3, 'glass');
  DECK_BANDS.forEach(([y0, y1], k) => f.box(b0, b1, k ? i1 - 0.05 : i1 - 0.02, face, Math.max(y0, k ? 0 : parapet + 0.02), y1, 'stone'));
  for (let k = 0; k < 6; k++) for (const i of [10.2, 12.2]) f.box(b0 + 0.1, b1 - 0.1, i - 0.04, i + 0.04, DECK_BANDS[k][1] - 0.05, DECK_BANDS[k + 1][0] + 0.05, 'copper');
}

export function buildEssoMarnixstraat(_w: number, _d: number, b: BuildingTools) {
  canopy(b);
  pavilion(b);
}
