import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {neckGable} from './neck-gable';
import {roofPrism} from './roof-prism-kit';
import {capRoofsUnderFronts, clipHalf, frontCoords, type FrontZone, type Ring3} from '../../src/canalRecall/landmarks/frontZones';
import {chordLength, frameAt, makeFrontKit, type Chord, type Col, type FrontKit, type Sec} from './street-front-kit';
import {cellarLight, stoep, streetDoor, type DoorLook} from './street-door-kit';
import {Front, strokeLetters} from './masonry-front-kit';
import source from './oude-turfmarkt-139-footprints.json';

/**
 * The Oude Turfmarkt range of the Binnengasthuis terrain, BAG pand 0363100012168172 (bouwjaar 1643, CC0): one cadastral
 * building from the Turfdraagsterpad to the Grimburgwal side, addresses Oude Turfmarkt 127, 129, 139-149 and
 * Binnengasthuisstraat 46 (BAG verblijfsobjecten). The lane brief called it the "Oude Turfmarkt 139 range"; the BAG and the
 * panoramas show it carries, north to south along the Rokin water:
 *  - the former De Nederlandsche Bank head office (rijksmonument 5780, W.A. Froger 1865-69), the Allard Pierson museum:
 *    sandstone front with end pavilions, side wings of four axes and the pedimented centre risaliet;
 *  - three 1642 Vingboons houses joined under one straight cornice (rijksmonument 5781), the University of Amsterdam front
 *    with its name on the frieze and the row of arched cellar lights;
 *  - the former Gesticht St. Bernardus (rijksmonument 5782, P.F. Laarman 1882-84), banded red and white brick with the
 *    1732 "T GASTHVISHOF" gate at its north end and the Bijzondere Collecties carriage entrance at its south end;
 *  - five canal houses: a warehouse under a bell gable (5783), a neck gable (5784), Vingboons' pilaster neck gable (5785),
 *    the 1884 neo-renaissance banded step gable (5786) and the house under a straight cornice with consoles (5787).
 * The installed `allard-pierson` model stands on the next pand north (0363100012165686, Oude Turfmarkt 125 and the
 * Turfdraagsterpad wing); it covers none of this ground.
 *
 * Native frame of oude-turfmarkt-139-footprints.json (x east, z south, y up from the 0.39 m NAP street). Rear and courtyard
 * massing: a closed prism under every 3DBAG LoD2.2 roof piece (CC BY 4.0), capped under the measured fronts. Street fronts:
 * walls 0.3 m outside the BAG chords with cut openings, measured on the rectified Gemeente Amsterdam panorama crops
 * (CC BY 4.0, artifacts/landmark-briefs/oude-turfmarkt-139/, 50 px per metre) listed per wall in the inventory.
 */
type P2 = [number, number];
const OFF = 0.3;
const ch = (a: P2, b: P2): Chord => ({a, b});
// Oude Turfmarkt, north to south (faces WSW). The DNB pavilions stand 0.6 m and the centre 1 m forward of the wings.
const PAV_N = ch([-36.273, -31.254], [-33.442, -24.068]);
const WING_N = ch([-32.861, -23.858], [-28.303, -12.553]);
const CENTRE = ch([-29.182, -12.076], [-23.525, -1.202]);
const WING_S = ch([-22.628, -1.669], [-16.183, 8.726]);
const PAV_S = ch([-16.356, 9.311], [-12.303, 15.835]);
const UVA = ch([-11.699, 15.942], [0.636, 33.777]);
const BERN = ch([0.635, 33.86], [17.095, 55.958]);
const HOUSES = ch([17.455, 56.65], [36.598, 81.397]);
// Binnengasthuisstraat side of the courtyard wing (faces E) and the dark brick north end on the Turfdraagsterpad side.
const COURT = ch([45.964, 1.979], [46.742, -31.486]);
const NORTH = ch([-7.106, -36.005], [-21.679, -34.582]);
const NORTH2 = ch([-21.679, -34.582], [-27.702, -36.088]);
const TEAL = ch([55.775, 59.34], [47.233, 48.071]);

// ---- massing: 3DBAG roof pieces, capped under the measured fronts --------------------------------------------------------
const ZONES: FrontZone[] = [
  {chord: PAV_N, s0: 0, s1: chordLength(PAV_N), depth: 3.0, cap: 18.2},
  {chord: WING_N, s0: 0, s1: chordLength(WING_N), depth: 3.0, cap: 18.2},
  {chord: CENTRE, s0: 0, s1: chordLength(CENTRE), depth: 3.0, cap: 18.2},
  {chord: WING_S, s0: 0, s1: chordLength(WING_S), depth: 3.0, cap: 18.2},
  {chord: PAV_S, s0: 0, s1: chordLength(PAV_S), depth: 3.0, cap: 18.2},
  {chord: UVA, s0: 0, s1: chordLength(UVA), depth: 9.0, cap: 17.6},
  {chord: BERN, s0: 0, s1: chordLength(BERN), depth: 6.0, cap: 13.8},
  // no zone over the five houses: their gables and the corniced front stand in front of the 3DBAG roofs, which rise behind
  // them as the photos show (a zone cut through these concave pieces left 3DBAG walls overlapping by 2 cm, a z-fight)
];
/**
 * Cuts every roof ring back to `d` behind each measured front over that front's length (0.65 m: the space of its reveals and doors), so a 3DBAG wall that bulges up to
 * 0.28 m outside the BAG chord (the St. Bernardus front) never stands within centimetres of the front wall or an opening's
 * back. Outside a front's length the ring is kept as it is.
 */
function trimBehindFronts(rings: Ring3[], chords: Chord[], d: number): Ring3[] {
  let out = rings;
  for (const c of chords) {
    const L = chordLength(c), tx = (c.b[0] - c.a[0]) / L, tz = (c.b[1] - c.a[1]) / L, k = tx * c.a[0] + tz * c.a[1];
    const before = {nx: -tx, nz: -tz, c: -k}, after = {nx: tx, nz: tz, c: k + L};
    const behind = {nx: tz, nz: -tx, c: d + tz * c.a[0] - tx * c.a[1]};
    const within = (r: Ring3) => clipHalf(clipHalf(r, {nx: tx, nz: tz, c: k}), {nx: -tx, nz: -tz, c: -(k + L)});
    out = out.flatMap(r => {
      const xs = r.map(p => frontCoords(c, p[0], p[2]));
      if (xs.every(q => q.o <= -d) || xs.every(q => q.s <= 0) || xs.every(q => q.s >= L)) return [r];
      return [clipHalf(r, before), clipHalf(r, after), clipHalf(within(r), behind)].filter(q => q.length >= 3 && Math.abs(area(q)) > 0.01);
    });
  }
  return out;
}
const area = (r: Ring3) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[2] - q[0] * p[2]; }, 0) / 2;
/** The massing rings after the trims and caps (exported for the geometry check). */
export const massingRings = (lifted: Ring3[]) => capRoofsUnderFronts(trimBehindFronts(lifted, [PAV_N, WING_N, CENTRE, WING_S, PAV_S, UVA, BERN], 0.65), ZONES);
export const liftedRoofs = () => source.roofs.filter(r => r.length === 1).map(r => r[0] as Ring3).filter(r => Math.max(...r.map(p => p[1])) > 1.0).map(r => r.map(p => [p[0], Math.max(0.1, p[1]), p[2]] as [number, number, number]));
function massing(b: BuildingTools) {
  const outer = source.roofs.filter(r => r.length === 1).map(r => r[0] as Ring3);
  // holed pieces: the 17.4 m roof behind St. Bernardus; the sloped -1.95..6.0 m service-ramp piece by the Binnengasthuisstraat
  // entrance is ground, not roof, and is dropped
  const holed = source.roofs.filter(r => r.length > 1 && Math.min(...r[0].map(p => p[1])) > 0.5);
  const wallFor = (r: Ring3): string => {
    const c = r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[2] / r.length], [0, 0]);
    if (c[1] < 16 && c[0] < 0) return 'stone';                   // the DNB block
    if (c[0] > 30 && c[1] < 10) return 'concrete';               // white courtyard housing
    return frontCoords(BERN, c[0], c[1]).s > -2 && frontCoords(BERN, c[0], c[1]).s < 28 && frontCoords(BERN, c[0], c[1]).o > -16 ? 'red' : 'brick';
  };
  const flat = (r: Ring3) => Math.max(...r.map(p => p[1])) - Math.min(...r.map(p => p[1])) < 0.3;
  // 3DBAG pieces at or under the street (the sunken service yard, -1.95 m) are ground, not roof: drop them; lift any other
  // vertex under 0.1 m so no prism reaches below the street datum
  const lifted = outer.filter(r => Math.max(...r.map(p => p[1])) > 1.0).map(r => r.map(p => [p[0], Math.max(0.1, p[1]), p[2]] as [number, number, number]));
  for (const r of massingRings(lifted)) roofPrism(b, [r], wallFor(r), flat(r) ? 'concrete' : 'slate');
  for (const r of holed) roofPrism(b, r as number[][][], 'brick', 'concrete');
}

/** The near-black green doors of the whole range: leaf, its slightly lighter raised panels, white frame, brass and iron. */
const BLACK: DoorLook = {leaf: 'blue', panel: 'sandstone', frame: 'gold', metal: 'concrete'};
const letters = (b: BuildingTools, c: Chord, o: number, text: string, t: number, y: number, cap: number, col: Col, max: number, stroke = 0.09) => strokeLetters(new Front(b, c.a, c.b), text, t, y, OFF + o, cap, col, max, stroke);

// ---- the DNB front (Allard Pierson) ---------------------------------------------------------------------------------------
/** Rusticated base, string course, cornice and attic band shared by every DNB section. */
function dnbSection(K: FrontKit, b: BuildingTools, c: Chord, top: number, s0 = 0, s1 = chordLength(c)): Sec {
  const S = K.sec(c, s0, s1, 0, top, 'stone');
  const f = K.faceFrame(S);
  const mid = (s0 + s1) / 2, w = s1 - s0;
  for (const y of [0.55, 2.6]) ledgeStrip(b, f, mid, y, w - 0.02, 0.06, 0.06, 'stone');           // rustication joints clear of the cellar lights
  slab(b, f, mid, 3.1, w, 0.3, 0.14, 'stone');                                                       // string course
  slab(b, f, mid, 8.2, w, 0.5, 0.12, 'stone');                                                       // band under the upper storey
  slab(b, f, mid, 13.6, w, 0.3, 0.1, 'stone');                                                       // architrave
  return S;
}
function dnbCornice(K: FrontKit, S: Sec) {
  K.coping(S, 17.3, 0.35, 0.35, 'stone');
  K.coping(S, 17.65, 0.55, 0.7, 'stone');
}
function wing(K: FrontKit, b: BuildingTools, c: Chord) {
  const L = chordLength(c), S = dnbSection(K, b, c, 17.3), f = K.faceFrame(S);
  const AX = [0.125, 0.375, 0.625, 0.875].map(k => k * L);
  for (const s of AX) {
    for (const sd of [-0.45, 0.45]) cellarLight(K, b, S, s + sd, 1.25, 0.62, 1.05, {bar: 'stone', back: 'slate', kind: 'lattice'});   // cellar lights behind a pale steel lattice (recording_2025-07-03_03-29-47_03336)
    K.opening(S, s, 3.7, 1.5, 3.3, {frame: 'bronze', cols: 2, rows: 3, depth: 0.2, barW: 0.1});
    slab(b, f, s, 7.05, 2.0, 0.28, 0.22, 'stone');                                 // window cornice on consoles
    for (const sd of [-0.9, 0.9]) slab(b, f, s + sd, 6.6, 0.18, 0.45, 0.18, 'stone');
    K.opening(S, s, 9.4, 1.5, 3.2, {frame: 'bronze', cols: 2, rows: 3, depth: 0.2, barW: 0.1});
    slab(b, f, s, 12.65, 2.0, 0.32, 0.2, 'stone');                                 // hood
    for (const sd of [-0.95, 0.95]) slab(b, f, s + sd, 9.3, 0.22, 3.4, 0.08, 'stone');   // architrave strips beside the window
    K.opening(S, s, 14.45, 1.6, 0.55, {frame: 'bronze', cols: 3, depth: 0.12, edge: 0.05});   // attic lights in the frieze
  }
  dnbCornice(K, S);
  slopeBehind(K, c);
  return S;
}
/**
 * A DNB end pavilion, the same on both ends: a white lower part with a tall portal (stone jambs with capitals, lintel, ledge,
 * two small lights over it) between rusticated strips, a deep moulded band, and the upper storey with one window under a
 * pediment on consoles. Measured on panorama TMX7316010203-001975 _001324 / _001319 rectified from across the water, and
 * recording_2025-07-03_03-29-47 _03328 / _03339 close by. `green`: the north door's panelled leaves; the south one is glazed.
 */
function pavilion(K: FrontKit, b: BuildingTools, c: Chord, green: boolean) {
  const L = chordLength(c), mid = L / 2, BAND = 7.8, UP = 8.2;
  const low = K.sec(c, 0, L, 0, BAND, 'gold');
  const up = K.sec(c, 0, L, BAND, 17.3, 'stone');
  const f = K.faceFrame(low), fu = K.faceFrame(up);
  // portal
  const DW = 2.6, DH = 4.8, DEEP = 0.32;
  if (green) {
    K.opening(low, mid, 0.05, DW, DH, {back: 'green', frame: 'green', cols: 2, edge: 0.08, depth: DEEP, barW: 0.1});
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) slab(b, f, mid + sd * DW / 4, 0.62 + k * 1.12, 0.5, 0.5, 0.05, 'gold', -DEEP);   // gilt squares on the leaves
  } else {
    // the museum entrance as it stands open in the daytime (2021-01-22 _001325/_001326, 2025-07-03 _03329): a poster panel over
    // the glass doors in pale steel, up one stone step
    const f0 = K.faceFrame(low, -DEEP), y0 = 0.35, half = y0 + 2.3, top = y0 + 4.5, lw = (DW - 0.16) / 2;
    K.opening(low, mid, y0, DW, 4.5, {back: 'glass', frame: 'concrete', edge: 0, depth: DEEP});
    slab(b, f0, mid, half, DW, top - half, 0.1, 'iron');
    letters(b, c, 0.105 - DEEP, 'ALLARD', mid, half + 1.35, 0.42, 'concrete', 2.2, 0.1);
    letters(b, c, 0.105 - DEEP, 'PIERSON', mid, half + 0.7, 0.42, 'concrete', 2.2, 0.1);
    for (const sd of [-1, 1]) {
      ledgeStrip(b, f0, mid + sd * (DW - 0.08) / 2, y0, 0.08, half - y0, 0.12, 'concrete');
      ledgeStrip(b, f0, mid + sd * 0.05, y0, 0.08, half - y0, 0.1, 'concrete');
      for (const [y, h] of [[y0, 0.16], [y0 + 1.0, 0.07], [half - 0.1, 0.1]] as const) ledgeStrip(b, f0, mid + sd * (lw / 2 + 0.05), y, lw - 0.1, h, 0.1, 'concrete');
      slab(b, f0, mid + sd * 0.2, y0 + 0.75, 0.04, 0.7, 0.14, 'iron');
    }
    slab(b, f, mid, 0, DW + 0.02, y0, 0.3, 'stone');
  }
  for (const sd of [-1, 1]) {
    slab(b, f, mid + sd * (DW / 2 + 0.46), 0, 0.9, 0.7, 0.34, 'gold');              // plinth under the jamb in two tiers, its inner edge in line with the opening
    slab(b, f, mid + sd * (DW / 2 + 0.42), 0.7, 0.8, 0.5, 0.2, 'gold');
    slab(b, f, mid + sd * 1.65, 1.2, 0.6, 3.5, 0.12, 'gold');
    slab(b, f, mid + sd * 1.65, 4.7, 0.76, 0.22, 0.2, 'gold');                      // capital
    K.opening(low, mid + sd * 0.8, 6.2, 0.95, 1.1, {frame: 'bronze', depth: 0.14});
  }
  slab(b, f, mid, 4.92, 3.9, 0.7, 0.12, 'gold');                                    // lintel (the ARCHEOLOGISCH MUSEUM letters are 0.2 m)
  slab(b, f, mid, 5.62, 4.5, 0.12, 0.3, 'gold');
  slab(b, f, mid, 5.74, 4.6, 0.14, 0.42, 'gold');                                   // ledge over the portal
  // rusticated strips at the corners on a stepped plinth
  const RW = 1.45;
  for (const s of [RW / 2 + 0.03, L - RW / 2 - 0.03]) {
    slab(b, f, s, 0, RW, 0.95, 0.24, 'gold');
    slab(b, f, s, 0.95, RW, 0.3, 0.16, 'gold');
    for (let k = 0; k < 13; k++) slab(b, f, s, 1.36 + k * 0.49, RW - 0.1, 0.39, 0.07, 'gold');
  }
  // the moulded band between the white part and the bare stone above
  slab(b, fu, mid, BAND, L, 0.16, 0.2, 'gold');
  slab(b, fu, mid, BAND + 0.16, L, UP - BAND - 0.16, 0.42, 'gold');
  // upper storey: balustrade panel, window in its architrave, blind panels in raised frames either side
  slab(b, fu, mid, 9.28, L, 0.14, 0.14, 'stone');                                   // sill course
  for (let k = 0; k < 6; k++) slab(b, fu, mid - 0.75 + k * 0.3, UP, 0.14, 1.08, 0.12, 'stone');
  K.opening(up, mid, 9.55, 1.55, 3.3, {frame: 'bronze', cols: 2, bars: [2.3], depth: 0.14, barW: 0.09});
  for (const sd of [-1, 1]) {
    slab(b, fu, mid + sd * 0.98, 9.42, 0.36, 3.65, 0.06, 'stone');
    slab(b, fu, mid + sd * 1.3, 12.7, 0.24, 1.5, 0.42, 'stone');                    // consoles carrying the pediment
  }
  slab(b, fu, mid, 13.07, 2.32, 0.24, 0.06, 'stone');
  slab(b, fu, mid, 13.31, 2.32, 0.7, 0.06, 'stone');                                // frieze panel
  slab(b, fu, mid, 14.2, 3.2, 0.18, 0.6, 'stone');                                  // pediment: bed, field, raking cornice, end and top ornaments
  poly(b, fu, mid, 14.38, [[-1.35, 0], [1.35, 0], [0, 0.74]], 0.4, 'stone');
  poly(b, fu, mid, 14.38, [[-1.6, 0], [-1.3, 0], [0, 0.72], [1.3, 0], [1.6, 0], [1.6, 0.1], [0, 0.98], [-1.6, 0.1]], 0.6, 'stone');
  for (const [x, y, h] of [[-1.45, 14.5, 0.36], [1.45, 14.5, 0.36], [0, 15.2, 0.5]] as const) slab(b, fu, mid + x, y, 0.22, h, 0.3, 'stone');
  for (const s of [1.0, L - 1.0]) {
    for (const [y, h] of [[9.75, 4.8], [14.9, 1.0]] as const) {                     // tall panel and the small one over it
      for (const sd of [-1, 1]) slab(b, fu, s + sd * 0.53, y, 0.14, h, 0.1, 'stone');
      for (const yy of [y, y + h - 0.14]) slab(b, fu, s, yy, 0.92, 0.14, 0.1, 'stone');
    }
  }
  slab(b, fu, mid, 16.1, L, 0.28, 0.12, 'stone');                                   // architrave under the frieze
  dnbCornice(K, up);
  slopeBehind(K, c);
}
/** Slate slope behind a DNB cornice up to the 3DBAG roof 3 m back (the roof the photos show over the cornice). */
function slopeBehind(K: FrontKit, c: Chord) {
  K.along(c, 0.02, chordLength(c) - 0.02, [[OFF + 0.2, 18.2], [-3.0, 19.6], [-3.0, 18.1], [OFF + 0.2, 18.1]], 'slate');
}
function centre(K: FrontKit, b: BuildingTools) {
  const L = chordLength(CENTRE), S = dnbSection(K, b, CENTRE, 17.3), f = K.faceFrame(S), mid = L / 2;
  const AX = [mid - 2.75, mid, mid + 2.75];
  for (const s of AX) {
    for (const sd of [-0.52, 0.52]) K.opening(S, s + sd, 1.2, 0.85, 1.1, {frame: 'stone', back: 'stone', edge: 0, depth: 0.28});   // stone recesses, never glazed (recording_2025-07-03_03-29-47_03332)
    K.opening(S, s, 3.8, 1.6, 3.5, {frame: 'bronze', cols: 2, rows: 3, depth: 0.2, barW: 0.1});
    slab(b, f, s, 7.4, 2.1, 0.3, 0.22, 'stone');
    K.opening(S, s, 9.5, 1.6, 3.7, {frame: 'bronze', cols: 2, rows: 3, depth: 0.2, barW: 0.1});
    poly(b, f, s, 13.4, [[-1.1, 0], [1.1, 0], [0, 0.6]], 0.25, 'stone');                 // small pediments over the upper windows
    for (let k = 0; k < 5; k++) slab(b, f, s - 0.6 + k * 0.3, 8.45, 0.12, 0.75, 0.2, 'stone');   // balustrade
    slab(b, f, s, 9.2, 1.9, 0.12, 0.24, 'stone');
  }
  // fluted pilasters of the upper storey: pairs at each end, single ones between the axes
  for (const s of [0.45, 1.35, mid - 1.38, mid + 1.38, L - 1.35, L - 0.45]) {
    slab(b, f, s, 9.0, 0.5, 4.6, 0.22, 'stone');
    for (const d of [-0.12, 0, 0.12]) ledgeStrip(b, f, s + d, 9.15, 0.04, 4.3, 0.26, 'stone');
  }
  dnbCornice(K, S);
  slopeBehind(K, CENTRE);
  // pediment over the risaliet: tympanum from the cornice, raking cornice, relief group, acroteria
  const fp = K.faceFrame(S, -0.2);
  poly(b, fp, mid, 18.2, [[-L / 2 + 0.3, 0], [L / 2 - 0.3, 0], [0, 2.45]], 1.2, 'stone');
  poly(b, K.faceFrame(S, 0.75), mid, 18.2, [[-L / 2 + 0.1, 0], [-L / 2 + 0.6, 0], [0, 2.3], [L / 2 - 0.6, 0], [L / 2 - 0.1, 0], [0, 2.75]], 0.35, 'stone');
  // relief: seated and reclining figures as low blocks inside the field (simplified; sculpture track for the figures)
  const fr = K.faceFrame(S, 0.95);
  for (const [x, w, h] of [[0, 0.9, 1.5], [-1.3, 0.8, 1.05], [1.3, 0.8, 1.05], [-2.7, 1.2, 0.55], [2.7, 1.2, 0.55]] as const) slab(b, fr, mid + x, 18.3, w, h, 0.17, 'stone');
  // acroteria: figure group on the apex, urns on the corners (blocks; sculpture track)
  slab(b, fp, mid, 20.6, 0.9, 1.1, 0.9, 'stone');
  for (const sd of [-1, 1]) slab(b, fp, mid + sd * (L / 2 - 0.7), 18.2, 0.6, 0.9, 0.6, 'stone');
}
function dnb(K: FrontKit, b: BuildingTools) {
  pavilion(K, b, PAV_N, true);
  wing(K, b, WING_N);
  letters(b, WING_N, 0.1, 'ALLARD PIERSON MUSEUM', chordLength(WING_N) * 0.47, 2.86, 0.34, 'gold', 6.6, 0.1);
  centre(K, b);
  wing(K, b, WING_S);
  pavilion(K, b, PAV_S, false);
  // returns where the pavilions and the centre stand forward of the wings
  K.endCap(PAV_N, chordLength(PAV_N), 0, 18.2, 'stone', 1, -0.75);
  K.endCap(CENTRE, 0, 0, 18.2, 'stone', -1, -0.8);
  K.endCap(CENTRE, chordLength(CENTRE), 0, 18.2, 'stone', 1, -0.8);
  K.endCap(PAV_S, 0, 0, 18.2, 'stone', -1, -0.75);
  K.endCap(PAV_N, 0, 0, 18.2, 'stone', -1, -0.75);
}

// ---- three Vingboons houses under one cornice: the University of Amsterdam front -------------------------------------------
function uva(K: FrontKit, b: BuildingTools) {
  const L = chordLength(UVA), P = K.sec(UVA, 0, L, 0, 2.15, 'stone'), S = K.sec(UVA, 0, L, 2.15, 15.3, 'brick'), f = K.faceFrame(S);
  const AX = [1.5, 3.7, 5.86, 8.76, 10.96, 13.16, 16.1, 18.3, 20.5].map(s => s * L / 21.7);
  for (const s of AX) {
    for (const sd of [-0.4, 0.4]) cellarLight(K, b, P, s + sd, 0.75, 0.5, 0.95, {rise: 0.25, bar: 'concrete'});   // glass behind pale bars in the grey stone base
    K.opening(S, s, 2.3, 1.3, 4.0, {cols: 2, rows: 4, frame: 'white', depth: 0.16});
    K.opening(S, s, 7.0, 1.3, 2.8, {cols: 2, rows: 3, frame: 'white', depth: 0.16});
    K.opening(S, s, 10.7, 1.3, 1.95, {cols: 2, rows: 2, frame: 'white', depth: 0.16});
    K.opening(S, s, 13.0, 1.3, 1.9, {cols: 2, rows: 2, frame: 'white', depth: 0.16});
    for (const y of [6.5, 10.2, 12.75]) slab(b, f, s, y, 1.5, 0.12, 0.08, 'gold');   // sills
  }
  for (const s of [7.3, 14.65].map(v => v * L / 21.7)) slab(b, f, s, 2.1, 0.22, 13.2, 0.06, 'brick');   // joints of the three houses
  // white entablature with the frieze and the straight cornice (the UNIVERSITEIT VAN AMSTERDAM letters are skipped: too small)
  K.coping(S, 15.3, 1.5, 0.12, 'gold', 0.05, L);
  K.coping(S, 16.8, 0.8, 0.5, 'gold', 0.05, L);
  K.endCap(UVA, 0, 0, 17.6, 'brick', -1, -0.75);
  K.along(UVA, 0.05, L - 0.05, [[OFF + 0.4, 17.6], [-9.0, 19.8], [-9.0, 17.5], [OFF + 0.4, 17.5]], 'slate');   // the slate slope over the cornice
}

// ---- St. Bernardus (Bijzondere Collecties) ------------------------------------------------------------------------------
function bernardus(K: FrontKit, b: BuildingTools) {
  const L = chordLength(BERN);
  // the T GASTHVISHOF gate bay: brown brick with white bands, white stone portal with the wooden door set back in it, a barred
  // window under a pediment (b_20241211_0954_Track19_Sphere_00269 to scale, recording_2025-07-03_03-29-47_03321 close by)
  const GW = 4.07, GS = 2.1, G = K.sec(BERN, 0, GW, 0, 13.8, 'greyBrick'), fg = K.faceFrame(G);
  streetDoor(K, b, G, GS, 0.05, 1.2, 2.5, {leaf: 'bronze', panel: 'ochre', frame: 'bronze', metal: 'iron'}, {rise: 0.6, depth: 0.34, panels: [0.35, 0.65]});
  for (const sd of [-1, 1]) slab(b, fg, GS + sd * 0.88, 0, 0.55, 1.95, 0.16, 'gold');
  slab(b, fg, GS, 2.95, 2.3, 0.5, 0.16, 'gold');
  for (const sd of [-1, 1]) slab(b, fg, GS + sd * 0.95, 1.95, 0.4, 1.0, 0.16, 'gold');
  K.archHead(G, GS, 1.95, 1.2, 0.6, 0.18, 0.2, 'gold');
  slab(b, fg, GS, 3.45, 2.5, 0.14, 0.3, 'gold');
  slab(b, fg, 0.42, 0.02, 0.76, 1.3, 0.06, 'gold');
  slab(b, fg, GW - 0.44, 0.02, 0.8, 1.3, 0.06, 'gold');
  K.opening(G, GS, 3.85, 1.2, 1.7, {cols: 2, frame: 'gold'});
  for (let k = 0; k < 5; k++) slab(b, fg, GS - 0.52 + k * 0.26, 3.8, 0.035, 1.85, 0.05, 'iron', 0.08);
  for (const y of [4.25, 5.1]) slab(b, fg, GS, y, 1.5, 0.05, 0.12, 'iron');
  poly(b, fg, GS, 5.7, [[-1.0, 0], [1.0, 0], [1.0, 0.1], [0, 0.6], [-1.0, 0.1]], 0.2, 'gold');
  K.opening(G, GS, 7.0, 1.2, 2.2, {cols: 2, rows: 2, frame: 'gold'});
  K.opening(G, GS, 10.4, 1.2, 1.5, {cols: 2, frame: 'gold'});
  for (const y of [2.1, 4.7, 5.85, 9.5, 10.3, 12.0]) for (const [a, c] of stripsAround(G, 0, GW, y, 0.2)) ledgeStrip(b, fg, (a + c) / 2, y, c - a, 0.2, 0.05, 'gold');
  // the main front: nine axes in bays of four, three and two, on a grey stone base with a basement window under every window
  const S = K.sec(BERN, GW, L, 5.0, 13.8, 'red'), f = K.faceFrame(S);
  const AX = [6.25, 8.4, 10.9, 13.05, 16.05, 18.3, 20.65, 23.8, 26.05], DOOR = 18.3, SPLIT = [14.6, 22.2], BASE = 1.55;
  const D0 = DOOR - 0.95, D1 = DOOR + 0.95, bay = K.sec(BERN, D0, D1, 0, 5.0, 'red');
  const side = (s: number, base: Sec[]) => base[s < DOOR ? 0 : 1];
  const foot = [K.sec(BERN, GW, D0, 0, BASE, 'stone'), K.sec(BERN, D1, L, 0, BASE, 'stone')], ground = [K.sec(BERN, GW, D0, BASE, 5.0, 'red'), K.sec(BERN, D1, L, BASE, 5.0, 'red')];
  const cuts = [GW, ...AX.flatMap(s => s === DOOR ? [s - 0.95, s + 0.95] : [s - 0.6, s + 0.6]), L];
  for (let k = 0; k < cuts.length; k += 2) {                                          // piers of the base, wider at the foot
    const m = (cuts[k] + cuts[k + 1]) / 2, w = cuts[k + 1] - cuts[k];
    slab(b, f, m, 0, w, 0.45, 0.32, 'stone');
    slab(b, f, m, 0.45, w, 0.45, 0.2, 'stone');
  }
  for (const [s0, s1] of [[GW, DOOR - 0.95], [DOOR + 0.95, L]]) {
    slab(b, f, (s0 + s1) / 2, 0.9, s1 - s0, 0.45, 0.14, 'stone');
    slab(b, f, (s0 + s1) / 2, 1.35, s1 - s0, 0.2, 0.28, 'stone');
  }
  letters(b, BERN, 0.15, 'BIJZONDERE COLLECTIES', 9.6, 1.13, 0.3, 'iron', 5.6, 0.09);
  for (const s of AX) {
    if (s === DOOR) {
      streetDoor(K, b, bay, s, 0.05, 1.76, 3.15, BLACK, {leaves: 2, panels: [0.28, 0.36, 0.36], depth: 0.34, light: {h: 0.95, rise: 0.88, pattern: 'fan'}});
      K.archHead(S, s, 3.35, 1.76, 0.88, 0.32, 0.08, 'gold');
      slab(b, f, s, 4.95, 2.9, 0.5, 0.12, 'stone');
    } else {
      cellarLight(K, b, side(s, foot), s, 0.14, 1.14, 0.62, {bar: 'gold', frame: 'gold', kind: 'plain'});
      K.opening(side(s, ground), s, 1.8, 1.2, 3.1, {cols: 3, bars: [1.9], frame: 'iron'});
      for (const d of [-0.62, -0.31, 0, 0.31, 0.62]) slab(b, f, s + d, 4.98, 0.2, 0.42, 0.07, 'gold');
    }
    K.opening(S, s, 6.45, 1.2, 2.4, {cols: 3, bars: [1.45], frame: 'iron'});
    slab(b, f, s, 8.86, 1.3, 0.14, 0.09, 'gold');
    K.archHead(S, s, 9.0, 1.2, 0.5, 0.2, 0.07, 'gold', 'gold');
    for (const sd of [-0.31, 0.31]) K.opening(S, s + sd, 10.45, 0.5, 2.25, {rise: 0.25, frame: 'gold', depth: 0.14, edge: 0.05});
    K.blindArch(S, s, 10.45, 1.45, 2.65, 0.16, 0.06, 'gold');
  }
  for (const at of [5.0, 7.3, 9.65, 12.0, 14.2, 15.0, 17.2, 19.5, 21.8, 22.6, 24.9, 27.1]) poly(b, f, at, 9.45, [[0, 0], [0.22, 0.3], [0, 0.6], [-0.22, 0.3]], 0.06, 'iron');   // iron lilies of the anchors
  for (const s of SPLIT) slab(b, f, s, BASE, 0.1, 12.2, 0.1, 'iron');                 // rainwater pipes between the bays
  // white speklagen on the brick piers between the openings
  for (let y = 1.95; y < 13.2; y += 0.6) for (const [a, c] of y < 5 ? [...stripsAround(ground[0], GW, D0, y, 0.13), ...stripsAround(ground[1], D1, L, y, 0.13)] : stripsAround(S, GW, L, y, 0.13)) ledgeStrip(b, f, (a + c) / 2, y, c - a, 0.13, 0.05, 'gold');
  for (const y of [6.05, 10.1]) slab(b, f, (GW + L) / 2, y, L - GW, 0.3, 0.16, 'stone');
  K.coping(G, 13.8, 0.35, 0.3, 'gold');
  K.coping(S, 13.8, 0.35, 0.3, 'gold');
  K.along(BERN, 0.05, L - 0.05, [[OFF + 0.2, 14.05], [-6.0, 17.1], [-6.0, 13.75], [OFF + 0.2, 13.75]], 'slate');
  K.endCap(BERN, L, 0, 13.8, 'red', 1, -0.75);
}

/** Brick runs of a band at height y..y+h between the section's cut openings (each opening widened by `gap`). */
function stripsAround(S: Sec, from: number, to: number, y: number, h: number, gap = 0.1): [number, number][] {
  const block = S.F.holes.filter(o => o.y0 - 0.05 < y + h && y < o.y1 + 0.3).map(o => [S.s0 + o.t0 - gap, S.s0 + o.t1 + gap] as [number, number]).sort((p, q) => p[0] - q[0]);
  const out: [number, number][] = [];
  let cur = from + 0.02;
  for (const [a, c] of block) { if (a > cur + 0.15) out.push([cur, a]); cur = Math.max(cur, c); }
  if (to - 0.02 > cur + 0.15) out.push([cur, to - 0.02]);
  return out;
}

// ---- five canal houses -----------------------------------------------------------------------------------------------------
type House = {s0: number; s1: number; wall: Col};
function houses(K: FrontKit, b: BuildingTools) {
  const fH = frameAt(HOUSES, 0, OFF);
  // every opening below is read from recording_2025-06-19_03-28-47_01226 laid flat on the row (0.02 m a pixel); doors, stoeps and
  // basements close by on recording_2025-07-03_03-29-47_03318 and _03313
  // 1. warehouse under a bell gable (5783): white ground storey with the museum passage, loading doors on the centre axis
  {
    const h: House = {s0: 0, s1: 5.45, wall: 'ochre'}, m = 2.78;
    const low = K.sec(HOUSES, h.s0, h.s1, 0, 4.8, 'gold');
    streetDoor(K, b, low, 2.25, 0.05, 3.3, 3.2, BLACK, {leaves: 4, panels: [0.36, 0.36, 0.28], glazed: true, depth: 0.26});
    streetDoor(K, b, low, 4.8, 0.05, 0.75, 2.55, BLACK, {panels: [0.45, 0.55], depth: 0.15, light: {h: 1.3}});
    slab(b, fH, 2.25, 3.38, 3.5, 0.75, 0.08, 'gold');
    letters(b, HOUSES, 0.09, 'ALLARDPIERSON', 2.25, 3.75, 0.34, 'slate', 3.2, 0.1);
    for (const s of [0.3, 4.2, 5.33]) slab(b, fH, s, 0, 0.22, 4.4, 0.1, 'gold');      // pilasters of the white shop front
    for (const s of [0.45, 4.1]) slab(b, fH, s, 0, 0.3, 0.3, 0.45, 'stone');          // guard stones at the gate
    slab(b, fH, 2.72, 4.45, 5.4, 0.16, 0.22, 'gold');
    slab(b, fH, 2.72, 4.61, 5.44, 0.2, 0.36, 'gold');
    const S = K.sec(HOUSES, h.s0, h.s1, 4.8, 15.95, h.wall);
    for (const [y, hh] of [[5.0, 2.1], [8.75, 1.45], [11.85, 1.2], [14.45, 1.05]] as const) for (const s of [1.0, 4.55]) K.opening(S, s, y, 0.68, hh, {cols: 2, rows: hh > 2 ? 4 : 3, frame: 'gold'});
    K.opening(S, m, 5.0, 1.5, 2.1, {frame: 'gold', cols: 4, rows: 4});
    for (const [y, hh] of [[7.75, 2.4], [10.75, 2.25], [13.6, 2.0]] as const) streetDoor(K, b, S, m, y, 1.5, hh, {...BLACK, leaf: 'green', frame: 'green'}, {leaves: 2, panels: [0.4, 0.6], glazed: y < 13, depth: 0.16});
    for (const y of [7.18, 10.22, 13.08, 15.68]) slab(b, fH, m, y, 1.65, 0.3, 0.12, 'gold');
    neckGable(b, fH, {x0: h.s0 + 0.05, x1: h.s1 - 0.05, axis: 2.78, neckHalf: 0.95, shoulderY: 15.95, clawTopY: 18.3, corniceY: 18.45, corniceH: 0.2,
      corniceHalf: 1.0, apexY: 19.1, thick: 0.45, crown: 'segment', footScroll: false}, {wall: h.wall, trim: 'gold', neck: h.wall, lights: {at: [2.78], y: 16.3, w: 0.6, h: 0.65}});
  }
  // 2. neck gable, dark brick (5784), its door up a stoep
  {
    const h: House = {s0: 5.45, s1: 11.65, wall: 'greyBrick'}, AX = [6.65, 8.55, 10.45];
    const base = K.sec(HOUSES, h.s0, h.s1, 0, 1.75, 'stone'), S = K.sec(HOUSES, h.s0, h.s1, 1.75, 14.2, h.wall);
    streetDoor(K, b, S, AX[0], 1.8, 1.15, 2.6, BLACK, {panels: [0.25, 0.5, 0.25], light: {h: 0.88, pattern: 'fan'}});
    streetDoor(K, b, base, 10.45, 0.06, 1.2, 1.12, BLACK, {leaves: 2, panels: [1], depth: 0.2});   // basement hatch
    cellarLight(K, b, base, 8.6, 0.35, 1.1, 0.75, {bar: 'iron', frame: 'gold', kind: 'lattice'});
    ledgeStrip(b, fH, (h.s0 + h.s1) / 2, 1.62, h.s1 - h.s0 - 0.02, 0.12, 0.1, 'stone');
    for (const s of AX.slice(1)) K.opening(S, s, 2.0, 1.3, 3.2, {cols: 4, rows: 6, frame: 'gold', barW: 0.04});
    for (const s of AX) {
      K.opening(S, s, 6.05, 1.3, 2.35, {cols: 4, rows: 5, frame: 'gold', barW: 0.04});
      K.opening(S, s, 9.4, 1.3, 1.8, {cols: 4, rows: 4, frame: 'gold', barW: 0.04});
      if (s !== AX[1]) K.opening(S, s, 12.25, 1.3, 1.3, {cols: 4, rows: 3, frame: 'gold', barW: 0.04});
    }
    streetDoor(K, b, S, AX[1], 11.9, 1.3, 1.65, BLACK, {leaves: 2, panels: [1], depth: 0.16});
    stoep(b, HOUSES, OFF, 5.75, 7.6, 1.62, 1.5, [{side: 1, steps: 7, run: 0.27}], 'stone', 'iron');
    neckGable(b, fH, {x0: h.s0 + 0.05, x1: h.s1 - 0.05, axis: 8.6, neckHalf: 1.27, shoulderY: 14.2, clawTopY: 15.3, corniceY: 17.2, corniceH: 0.28,
      corniceHalf: 1.35, apexY: 17.95, thick: 0.45, crown: 'segment', footScroll: false}, {wall: h.wall, trim: 'gold', neck: h.wall, lights: {at: [8.6], y: 14.5, w: 1.05, h: 1.05}});
  }
  // 3. Vingboons' pilaster neck gable (5785): white cornices on every storey, the ornate white top, a white-painted base
  {
    const h: House = {s0: 11.65, s1: 18.8, wall: 'greyBrick'}, AX = [13.05, 15.25, 17.35], m = 15.22;
    const base = K.sec(HOUSES, h.s0, h.s1, 0, 1.6, 'gold'), S = K.sec(HOUSES, h.s0, h.s1, 1.6, 13.7, h.wall);
    streetDoor(K, b, S, AX[2], 1.65, 1.3, 2.75, BLACK, {leaves: 2, panels: [0.35, 0.65], light: {h: 1.45, pattern: 'fan'}});
    streetDoor(K, b, base, 13.05, 0.05, 1.4, 1.5, BLACK, {leaves: 2, panels: [0.45, 0.55], rise: 0.25, depth: 0.2});
    for (const s of [14.75, 15.6]) cellarLight(K, b, base, s, 0.75, 0.5, 0.78, {bar: 'iron'});
    slab(b, fH, 14.05, 1.6, 4.76, 0.95, 0.08, 'gold');                                 // the painted base runs on up to the window sills
    slab(b, fH, 14.05, 2.55, 4.8, 0.12, 0.16, 'gold');
    for (const s of AX.slice(0, 2)) K.opening(S, s, 2.75, 1.4, 3.05, {cols: 4, rows: 6, frame: 'gold', barW: 0.04});
    for (const s of AX) {
      K.opening(S, s, 7.35, 1.3, 2.05, {cols: 4, rows: 4, frame: 'gold', barW: 0.04});
      K.opening(S, s, 10.6, 1.3, 1.65, {cols: 4, rows: 3, frame: 'gold', barW: 0.04});
    }
    for (const [y, hh] of [[6.1, 0.45], [6.85, 0.4], [9.75, 0.5], [12.5, 0.45], [13.5, 0.22]] as const) slab(b, fH, m, y, h.s1 - h.s0 - 0.1, hh, 0.2, 'gold');
    for (const [y, hh] of [[7.25, 2.5], [10.25, 2.25]] as const) for (const s of [h.s0 + 0.3, 14.15, 16.3, h.s1 - 0.3]) slab(b, fH, s, y, 0.42, hh, 0.12, 'gold');   // pilasters
    neckGable(b, fH, {x0: h.s0 + 0.05, x1: h.s1 - 0.05, axis: 15.25, neckHalf: 1.42, shoulderY: 13.7, clawTopY: 15.9, corniceY: 18.8, corniceH: 0.35,
      corniceHalf: 1.65, apexY: 19.8, thick: 0.45, crown: 'segment', footScroll: false}, {wall: h.wall, trim: 'gold', neck: h.wall, lights: {at: [14.85, 15.65], y: 13.95, w: 0.65, h: 1.15}});
    slab(b, fH, 15.25, 17.95, 2.9, 0.35, 0.14, 'gold');
    slab(b, fH, 15.25, 16.0, 1.35, 1.5, 0.1, 'gold');                                 // carved frame round the small attic light
    slab(b, fH, 15.25, 16.5, 0.4, 0.5, 0.14, 'glass');
  }
  // 4. the 1884 neo-renaissance front (5786): red brick with white bands, sunburst fans, stepped gable, a grey stone base
  {
    const h: House = {s0: 18.8, s1: 25.85, wall: 'red'}, AX = [20.1, 22.2, 24.3], m = (h.s0 + h.s1) / 2;
    const base = K.sec(HOUSES, h.s0, h.s1, 0, 1.75, 'stone'), S = K.sec(HOUSES, h.s0, h.s1, 1.75, 13.5, h.wall);
    streetDoor(K, b, S, AX[0], 1.8, 1.3, 2.55, BLACK, {leaves: 2, panels: [0.4, 0.6], glazed: true, light: {h: 0.95}});
    cellarLight(K, b, base, 22.2, 0.45, 1.2, 1.05, {rise: 0.2, bar: 'iron', frame: 'gold'});
    streetDoor(K, b, base, 24.3, 0.05, 1.35, 1.5, BLACK, {leaves: 2, panels: [0.4, 0.6], rise: 0.25, depth: 0.2});
    slab(b, fH, 23.35, 1.75, 4.9, 0.36, 0.08, 'stone');
    for (const s of AX.slice(1)) K.opening(S, s, 2.25, 1.3, 3.2, {bars: [2.2], frame: 'green'});
    for (const s of AX) {
      K.opening(S, s, 6.8, 1.3, 2.1, {bars: [1.4], cols: 2, frame: 'green'});
      fan(b, fH, s, 9.1, 1.7);
      K.opening(S, s, 10.2, 1.3, 1.9, {bars: [1.25], cols: 2, frame: 'green'});
      fan(b, fH, s, 12.45, 1.6);
    }
    slab(b, fH, m, 5.7, h.s1 - h.s0 - 0.1, 0.24, 0.2, 'gold');
    slab(b, fH, m, 6.5, h.s1 - h.s0 - 0.1, 0.2, 0.26, 'gold');
    for (let k = 0; k < 12; k++) slab(b, fH, h.s0 + 0.35 + k * (h.s1 - h.s0 - 0.7) / 11, 5.94, 0.16, 0.56, 0.18, 'gold');   // consoles of the string course
    slab(b, fH, m, 9.95, h.s1 - h.s0 - 0.1, 0.18, 0.12, 'gold');
    for (const y of [2.45, 3.45, 4.6, 7.85, 11.1]) for (const [a, c] of stripsAround(S, h.s0, h.s1, y, 0.24, 0.12)) ledgeStrip(b, fH, (a + c) / 2, y, c - a, 0.24, 0.05, 'gold');
    stepGable(K, b, h, 13.5, 19.6, AX);
    // the stoep the doors of houses 3 and 4 share, with a flight at either end
    stoep(b, HOUSES, OFF, 16.55, 21.0, 1.62, 1.5, [{side: -1, steps: 7, run: 0.3}, {side: 1, steps: 7, run: 0.27}], 'stone', 'iron');
  }
  // 5. the house under a straight cornice with consoles (5787): balconettes on the first floor
  {
    const L = chordLength(HOUSES), h: House = {s0: 25.85, s1: L, wall: 'pink'}, AX = [26.95, 28.6, 30.42];
    const D0 = 29.7, base = K.sec(HOUSES, h.s0, D0, 0, 1.55, 'stone'), low = K.sec(HOUSES, h.s0, D0, 1.55, 4.5, h.wall), bay = K.sec(HOUSES, D0, h.s1, 0, 4.5, h.wall), S = K.sec(HOUSES, h.s0, h.s1, 4.5, 13.8, h.wall);
    streetDoor(K, b, bay, AX[2], 0.86, 1.05, 2.35, BLACK, {panels: [0.35, 0.65], light: {h: 0.85, pattern: 'cross'}});
    for (const s of [26.9, 28.5]) cellarLight(K, b, base, s, 0.14, 0.9, 0.55, {bar: 'iron', kind: 'lattice'});
    slab(b, fH, (h.s0 + D0) / 2, 1.35, D0 - h.s0 - 0.02, 0.18, 0.08, 'stone');
    for (const s of AX.slice(0, 2)) K.opening(low, s, 1.65, 1.1, 2.5, {cols: 2, rows: 4, frame: 'gold'});
    for (const s of AX) {
      K.opening(S, s, 5.1, 1.1, 2.55, {cols: 2, rows: 4, frame: 'gold'});
      K.opening(S, s, 8.4, 1.1, 1.9, {cols: 2, rows: 3, frame: 'gold'});
      K.opening(S, s, 11.1, 1.1, 1.95, {cols: 2, rows: 3, frame: 'gold'});
      slab(b, fH, s, 5.0, 1.35, 0.1, 0.16, 'gold');
      for (const y of [5.25, 5.75]) slab(b, fH, s, y, 1.2, 0.04, 0.1, 'iron');
      for (let k = 0; k < 7; k++) slab(b, fH, s - 0.54 + k * 0.18, 5.25, 0.025, 0.5, 0.09, 'iron');
    }
    slab(b, fH, 30.42, 0, 1.6, 0.42, 0.9, 'stone');                                   // two steps to the door
    slab(b, fH, 30.42, 0.42, 1.4, 0.4, 0.5, 'stone');
    for (const y of [0.35, 0.9]) slab(b, fH, 27.7, y, 3.5, 0.045, 0.045, 'iron', 1.2);   // fence round the basement area
    for (let k = 0; k <= 14; k++) slab(b, fH, 25.98 + k * 0.245, 0, 0.03, 0.95, 0.03, 'iron', 1.2);
    K.coping(S, 13.8, 0.95, 0.15, 'gold', h.s0, h.s1 - 0.06);
    K.coping(S, 14.75, 0.3, 0.55, 'gold', h.s0, h.s1 - 0.06);
    for (let k = 0; k < 7; k++) slab(b, fH, h.s0 + 0.3 + k * (L - h.s0 - 0.6) / 6, 14.2, 0.16, 0.55, 0.45, 'gold');   // consoles
    K.endCap(HOUSES, L, 0, 15.05, h.wall, 1, 0);
  }
  K.endCap(HOUSES, 0, 0, 15.95, 'ochre', -1, -0.6);
}
/** White sunburst fan over a window (the 1884 front's 'zonnewaaiers'): rays as thin wedges proud of the brick. */
function fan(b: BuildingTools, f: ReturnType<typeof frameAt>, s: number, y: number, w: number) {
  const r = w / 2;
  for (let k = 0; k < 7; k++) {
    const a0 = Math.PI * (k / 7) + 0.06, a1 = Math.PI * ((k + 1) / 7) - 0.06;
    poly(b, f, s, y, [[0.12 * Math.cos(a0), 0.12 * Math.sin(a0)], [r * Math.cos(a0), r * Math.sin(a0)], [r * Math.cos(a1), r * Math.sin(a1)], [0.12 * Math.cos(a1), 0.12 * Math.sin(a1)]], 0.06, 'gold');
  }
}
/** Stepped gable, symmetric: three steps each side with white copings, white scrolls in the angles. */
function stepGable(K: FrontKit, b: BuildingTools, h: House, shoulder: number, apex: number, AX: number[]) {
  const f = frameAt(HOUSES, 0, OFF), m = (h.s0 + h.s1) / 2, half = (h.s1 - h.s0) / 2 - 0.05;
  const steps = [half, half * 0.72, half * 0.48, half * 0.26], rise = (apex - shoulder) / steps.length;
  const outline: [number, number][] = [[-half, 0]];
  steps.forEach((w, i) => { outline.push([-w, (i + 1) * rise]); if (i + 1 < steps.length) outline.push([-steps[i + 1], (i + 1) * rise]); });
  const right = outline.slice(1).reverse().map(([x, y]) => [-x, y] as [number, number]);
  poly(b, f, m, shoulder, [...outline, ...right, [half, 0]], 0.45, 'red', -0.45);
  steps.forEach((w, i) => {
    const y = shoulder + (i + 1) * rise - 0.02;
    if (i + 1 < steps.length) for (const sd of [-1, 1]) slab(b, f, m + sd * (w + steps[i + 1]) / 2, y, w - steps[i + 1], 0.16, 0.1, 'gold');
    else slab(b, f, m, y, 2 * w, 0.16, 0.1, 'gold');
  });
  for (const sd of [-1, 1]) poly(b, f, m + sd * (steps[1] + 0.1), shoulder, [[-0.35, 0], [0.35, 0], [0, 0.9]], 0.1, 'gold');
  for (const s of [AX[1] - 0.55, AX[1] + 0.55]) slab(b, f, s, shoulder + 0.6, 0.7, 1.3, 0.06, 'glass');
  slab(b, f, AX[1], shoulder + 2.5, 0.8, 1.0, 0.06, 'glass');
  slab(b, f, m, shoulder - 0.3, h.s1 - h.s0 - 0.1, 0.3, 0.14, 'gold');
}

// ---- secondary walls ----------------------------------------------------------------------------------------------------
function court(K: FrontKit, b: BuildingTools) {
  // white 1980s housing on the Binnengasthuisstraat side of the courtyard wing (w03-91): four storeys of timber windows,
  // round balconies on its south part, the glass-block stair tower
  const L = chordLength(COURT), S = K.sec(COURT, 0, L, 0, 10.0, 'concrete'), f = K.faceFrame(S);
  for (let k = 0; k < 11; k++) {
    const s = 1.6 + k * 2.9;
    if (Math.abs(s - 21.9) < 1) continue;
    for (const [y, hh] of [[0.9, 1.5], [3.4, 1.4], [5.9, 1.4], [8.3, 1.2]] as const) K.opening(S, s, y, 2.0, hh, {cols: 3, frame: 'ochre', depth: 0.14});
  }
  K.opening(S, 21.9, 0.05, 1.6, 9.4, {rows: 14, cols: 3, frame: 'concrete', back: 'glass', depth: 0.1});
  for (const y of [2.8, 5.3, 7.8]) {                                               // round balconies on the south part
    slab(b, f, 4.5, y, 2.4, 0.15, 1.1, 'concrete');
    slab(b, f, 4.5, y + 0.15, 2.4, 0.9, 0.05, 'concrete', 1.05);
  }
  K.coping(S, 10.0, 0.25, 0.1, 'concrete');
  K.endCap(COURT, 0, 0, 10.0, 'concrete', -1, 0);
  K.endCap(COURT, L, 0, 10.0, 'concrete', 1, 0);
}
function north(K: FrontKit, b: BuildingTools) {
  // dark brick north end of the DNB block (w10-354, w27-14): tall round-headed windows
  for (const c of [NORTH, NORTH2]) {
    const L = chordLength(c), top = c === NORTH ? 7.0 : 19.4, S = K.sec(c, 0, L, 0, top, 'greyBrick');
    const n = Math.max(1, Math.floor(L / 3.2));
    for (let k = 0; k < n; k++) {
      const s = L * (k + 0.5) / n;
      if (top > 10) { K.opening(S, s, 4.0, 1.4, 3.4, {rise: 0.7, cols: 2, rows: 3, frame: 'bronze'}); K.opening(S, s, 9.6, 1.4, 3.2, {rise: 0.7, cols: 2, rows: 3, frame: 'bronze'}); K.opening(S, s, 14.6, 1.4, 2.6, {cols: 2, rows: 2, frame: 'bronze'}); }
      else K.opening(S, s, 3.5, 1.4, 2.4, {rise: 0.7, cols: 2, rows: 2, frame: 'bronze'});
    }
    K.coping(S, top, 0.2, 0.08, 'stone');
    K.endCap(c, 0, 0, top, 'greyBrick', -1, 0);
    K.endCap(c, L, 0, top, 'greyBrick', 1, 0);
    void b;
  }
}
function teal(K: FrontKit, b: BuildingTools) {
  // the glazed entrance with teal frames (w11-53, w28-54)
  const L = chordLength(TEAL), S = K.sec(TEAL, 0, L, 0, 13.4, 'concrete'), f = K.faceFrame(S);
  K.opening(S, 3.0, 0.4, 5.0, 2.8, {cols: 4, frame: 'copper', depth: 0.14});
  K.opening(S, 8.5, 0.4, 2.2, 3.6, {cols: 2, rows: 3, frame: 'copper', back: 'glass', depth: 0.2});
  for (const y of [4.4, 7.4, 10.4]) for (const s of [2.2, 5.6, 9.2, 12.3]) K.opening(S, s, y, 2.2, 1.6, {cols: 2, frame: 'copper'});
  slab(b, f, 8.5, 4.1, 3.6, 0.15, 1.3, 'copper');                                   // canopy over the door
  K.coping(S, 13.4, 0.2, 0.08, 'concrete');
  K.endCap(TEAL, 0, 0, 13.4, 'concrete', -1, 0);
  K.endCap(TEAL, L, 0, 13.4, 'concrete', 1, 0);
}

export function buildOudeTurfmarkt139(_w: number, _d: number, b: BuildingTools) {
  const K = makeFrontKit(b, OFF);
  massing(b);
  {
    dnb(K, b);
    uva(K, b);
    bernardus(K, b);
    houses(K, b);
    court(K, b);
    north(K, b);
    teal(K, b);
  }
  K.flush();
}
