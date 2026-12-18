import type {BuildingTools} from './cultural-builders';
import type {KioskDecal, KioskLettering, KioskSpec} from '../../src/canalRecall/kiosks/kioskKit';
import {addKiosk} from './kiosk-kit-tools';
import footprints from './kiosk-dr-falafel-footprints.json';
import lettering from './kiosk-lettering.json';

/**
 * Dr. Falafel, Nassaukade 900 (BAG pand 0363100012243757, 2016): the glass falafel kiosk on the Nassaukade corner at the
 * Kinkerstraat bridge, beside the tram stop. Kit variant `glass` (src/canalRecall/kiosks/kioskKit.ts).
 *
 * Footprint: the BAG outline (5.04 x 3.06 m, kiosk-dr-falafel-footprints.json) is the roof slab seen from above; the
 * glazed walls stand 0.27 m inside it, as the west panorama shows the slab overhanging both ends.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0), see kiosk-dr-falafel-inventory.json:
 *  - west (front, bearing 286), recording_2025-06-30_05-16-46_00533 rectified at 50 px/m: four equal glazed panels
 *    about 1.07 m wide in a white frame, frame 2.63 m tall, slab underside 2.77 m and top 3.1 m; "Dr. / Falafel" in
 *    white on the north panel, bottom 1.7 m, "Falafel" 0.15 m tall.
 *  - south (196), recording_2025-07-31_10-53-44_00800: a glazed panel with the same lettering, a grey solid panel and a
 *    black steel bar gate at the east end, all under the slab.
 *  - north (16), recording_2025-06-30_05-16-46_00537: grey solid panel (east) and a glazed door (west) with lettering.
 *  - east (106, canal side), TMX7316010203-001979_pano_0001_000187 (2021): two pale grey solid panels.
 *  - south-west, recording_2025-07-31_10-53-44_00797 (artifacts/kiosks/dr-falafel2/roof-crop.png): black corner posts on the
 *    white frame, a light metal band on the slab edge and a planted roof with tall grass tufts showing over the edge.
 *
 * Window decals and the room behind the glass (lane falafel 2026-12-17, feedback 984f6672 "get the look of this with the dr
 * falafel cartoon man" and ec46089f "awful inside model, please look up the decal"): the panes were opaque grey slabs with
 * pixel capitals. Now the glazed panels and the north door are clear (`KioskPanel.clear`) onto a modelled room, read off
 * the 2025-06-30 west crop (recording_2025-06-30_05-16-46_00533, glass rectified at ~350 px/m) and the 2025-07-31 views
 * (_00797 south-west, _00800 south):
 *  - "Dr." over "Falafel" in white bold serif on the glass, left-aligned 0.19 m in from the north panel's left edge:
 *    "Dr." 0.2 m wide with its foot at 1.94 m, "Falafel" 0.6 m wide at 1.75 m; the same pair on the south glass and the
 *    north door at 1.93 / 2.1 m. DejaVu Serif Bold outlines stand in for the unknown face (kiosk-lettering.json).
 *  - the mascot under the west lettering (a white cartoon chef in a tall cap, brown apron and light-blue trousers, one
 *    arm raised, from ~0.3 m to 1.6 m; _00797 shows it whole) and a second one under the south lettering: drawn as an
 *    stand-in at first (ovals and blocks); David then asked for a closer likeness (2026-12-18, note 326cab36, "yes
 *    copy"), so `figure` now draws the chef with toque, face, sleeves, hands, apron pocket, trousers and shoes.
 *  - through the glass: a warm wooden counter front along the west glass to ~1 m with a white worktop and a pale glass
 *    display on it, a white poster with a blue drawing hanging at the top of the second panel, a dark back wall with
 *    steel units, a white ceiling.
 *  Not drawn: the small "@drfalafelamsterdam" line (4 cm letters at the foot of the north panel) and the vertical
 *  handle text beside it.
 */
const OUT = lettering.lines as Record<'Dr.' | 'Falafel', {font: string; commands: NonNullable<KioskLettering['outline']>['commands']}>;
const outline = (t: 'Dr.' | 'Falafel') => ({font: 'DejaVu Serif Bold (approximation)', commands: OUT[t].commands});
/** The "Dr. / Falafel" pair left-aligned `left` metres in from a panel's left edge of `panelW`, "Falafel" `w` wide. */
function drFalafel(panelW: number, left: number, w: number, falafelBottom: number, drBottom: number): KioskLettering[] {
  const dr = w * 0.2 / 0.6;
  return [
    {text: 'Dr.', outline: outline('Dr.'), height: 1, maxWidth: dr, bottom: drBottom, along: -panelW / 2 + left + dr / 2},
    {text: 'Falafel', outline: outline('Falafel'), height: 1, maxWidth: w, bottom: falafelBottom, along: -panelW / 2 + left + w / 2},
  ];
}
/** The mascot under the lettering (David 2026-12-18, note 326cab36 "right idea, way too low poly", then "yes copy": a
 *  closer likeness is wanted), its feet at `feet`, scaled by `k` from the west one (1.3 m tall), in the colours and pose
 *  read off the panoramas: a puffed white chef's toque on a band, a round pink face (role bloomC) with eyes and a smile, a white coat with
 *  sleeves and round hands, the apron over it (layer 1), light-blue trousers and dark shoes; the right arm
 *  raised in a wave. Ellipses where the drawing is round, so it no longer reads as stacked blocks. */
function figure(along: number, feet: number, k: number, arm: boolean): KioskDecal[] {
  const y = (v: number) => feet + v * k, w = (v: number) => v * k, x = (v: number) => along + v * k;
  const d = (role: KioskDecal['role'], shape: KioskDecal['shape'], ax: number, bottom: number, width: number, height: number, layer: 0 | 1 = 0, angleDeg?: number): KioskDecal =>
    ({role, shape, along: x(ax), bottom: y(bottom), width: w(width), height: w(height), layer, ...(angleDeg ? {angleDeg} : {})});
  return [
    // toque: three puffs over a band
    d('vinyl', 'ellipse', -0.05, 1.16, 0.1, 0.12), d('vinyl', 'ellipse', 0.05, 1.16, 0.1, 0.12), d('vinyl', 'ellipse', 0, 1.2, 0.1, 0.11, 1),
    d('vinyl', 'rect', 0, 1.1, 0.15, 0.07, 1),
    // face, eyes and smile
    d('bloomC', 'ellipse', 0, 0.94, 0.15, 0.16),
    d('vinylDark', 'ellipse', -0.03, 1.03, 0.018, 0.024, 1), d('vinylDark', 'ellipse', 0.03, 1.03, 0.018, 0.024, 1),
    d('vinylAccent', 'ellipse', 0, 0.975, 0.06, 0.022, 1),
    // coat: shoulders, body and the lower arm
    d('vinyl', 'ellipse', 0, 0.78, 0.36, 0.16), d('vinyl', 'rect', 0, 0.36, 0.32, 0.5),
    d('vinyl', 'rect', -0.215, 0.5, 0.07, 0.28, 0, 8), d('bloomC', 'ellipse', -0.225, 0.45, 0.07, 0.07, 1),
    // apron
    d('vinylAccent', 'rect', 0, 0.36, 0.22, 0.42, 1),
    // trousers and shoes
    d('vinylDark', 'rect', -0.055, 0.08, 0.09, 0.28), d('vinylDark', 'rect', 0.055, 0.08, 0.09, 0.28),
    d('lining', 'ellipse', -0.07, 0.02, 0.13, 0.06), d('lining', 'ellipse', 0.07, 0.02, 0.13, 0.06),
    // the raised arm and its hand
    ...(arm ? [d('vinyl', 'rect', 0.23, 0.78, 0.075, 0.3, 1, -20), d('bloomC', 'ellipse', 0.29, 1.09, 0.08, 0.08, 1)] : []),
  ];
}

export const DR_FALAFEL: KioskSpec = {
  variant: 'glass', width: 4.5, depth: 2.5, wallHeight: 2.77, plinth: 0.06, post: 0.12, mullion: 0.1, frameDepth: 0.1,
  baseRail: 0.14, headRail: 0.2,
  faces: {
    front: {panels: [
      {kind: 'glass', width: 1, clear: true, lettering: drFalafel(0.99, 0.19, 0.6, 1.75, 1.94), decals: figure(0.0, 0.3, 1, true)},
      {kind: 'glass', width: 1, clear: true}, {kind: 'glass', width: 1, clear: true}, {kind: 'glass', width: 1, clear: true},
    ]},
    right: {panels: [
      {kind: 'glass', width: 1, clear: true, lettering: drFalafel(0.858, 0.18, 0.55, 1.93, 2.1), decals: figure(0.0, 0.7, 0.8, true)},
      {kind: 'solid', width: 0.95}, {kind: 'grille', width: 0.45},
    ]},
    back: {panels: [{kind: 'solid', width: 1}, {kind: 'solid', width: 1}]},
    left: {panels: [
      {kind: 'solid', width: 1},
      {kind: 'door', width: 0.9, clear: true, lettering: drFalafel(1.023, 0.18, 0.55, 1.93, 2.1)},
    ]},
  },
  roof: {kind: 'flat', thickness: 0.33, overhang: 0.27, band: {bottom: 0.1, height: 0.12}, green: {inset: 0.2, height: 0.1, tufts: 14}},
  cornerRole: 'corner',
  interior: {
    floor: 'floor', ceiling: 'ceiling', lining: 'lining',
    fittings: [
      // the wooden counter along the west glass, its white worktop and the pale glass display on it
      {face: 'front', along: 0.2, width: 3.7, y0: 0.06, y1: 0.98, depth: 0.55, off: 0.25, role: 'counter'},
      {face: 'front', along: 0.2, width: 3.76, y0: 0.98, y1: 1.07, depth: 0.62, off: 0.2, role: 'worktop'},
      {face: 'front', along: 0.4, width: 3.0, y0: 1.07, y1: 1.26, depth: 0.36, off: 0.35, role: 'display'},
      // the poster hanging at the top of the second panel (white sheet, blue drawing)
      {face: 'front', along: -0.42, width: 0.7, y0: 2.2, y1: 2.55, depth: 0.02, off: 0.4, role: 'poster'},
      // steel units against the dark back wall
      {face: 'back', along: 0, width: 3.6, y0: 0.06, y1: 0.9, depth: 0.6, off: 0.12, role: 'worktop'},
      {face: 'back', along: -0.6, width: 1.6, y0: 1.5, y1: 1.54, depth: 0.3, off: 0.12, role: 'frame'},
    ],
  },
};

export function buildKioskDrFalafel(_w: number, _d: number, b: BuildingTools) {
  addKiosk(b, DR_FALAFEL, {centre: footprints.rect.centre as [number, number], frontBearing: footprints.rect.frontBearing}, {
    frame: 'copper', glass: 'glass', solid: 'concrete', door: 'copper', plinth: 'dark', fascia: 'slate', roof: 'slate',
    lettering: 'gold', strut: 'dark', void: 'dark', corner: 'dark', trim: 'frame', green: 'green', foliage: 'green',
    floor: 'dark', ceiling: 'white', lining: 'dark', counter: 'bronze', worktop: 'white', display: 'stone', poster: 'white',
    vinyl: 'gold', vinylAccent: 'red', vinylDark: 'blue', bloomC: 'pink',
  });
}
