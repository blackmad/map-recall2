import type {BuildingTools} from './cultural-builders';
import type {KioskDecal, KioskLettering, KioskOutline, KioskSpec} from '../../src/canalRecall/kiosks/kioskKit';
import {addKiosk} from './kiosk-kit-tools';
import footprints from './kiosk-mr-blou-footprints.json';
import lettering from './kiosk-lettering.json';

/**
 * Mr Blou I Love You, Elandsgracht 150: the vegan falafel and salad kiosk on the wide pavement at the Elandsgracht /
 * Marnixstraat corner. No BAG pand or standplaats: the footprint is OSM building way w1311060949 (4.70 x 2.19 m),
 * which sits on the OSM shop node 9039944077. Kit variant `herring` (a boxed kiosk with a serving front), no flap.
 *
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0), see kiosk-mr-blou-inventory.json:
 *  - front (bearing 336), recording_2025-07-03_10-31-52_00262 (artifacts/kiosks/mr-blou/front-crop.png), in deep tree
 *    shade: three cream fascia boards 2.27-2.81 m (left "BREAKFAST LUNCH DINNER COFFEE" with a blue eye logo, centre
 *    "MR BLOU I LOVE YOU" in black over "VEGAN" in green, right "SALAD BAR TAKE AWAY CATERING SANDWICH"), a band of
 *    menu chalkboards 1.8-2.2 m, the open serving front with a glass vitrine on a 0.95 m counter, and a yellow
 *    vertical-boarded counter base.
 *  - sides/back: grey panels with vent louvres in the upper band (TMX7316010203-002637_pano_0000_000002, 2022, and
 *    recording_2025-07-03_10-31-52_00264, 2025).
 *
 * The lettered front (lane landmarks5 2026-12-17, feedback 69c6abf6 "custom model mr blou"): the model had a grey sign
 * panel, a dark band, a blue-grey band and ochre below. Re-read off the same 2025 front (8000 px equirectangular, the front
 * at ~280 px/m on its fascia; px measured along the 4.6 m front, the oblique taken as linear), left to right along the fascia:
 *  - a white end panel (0.34 m) with the shop's blue eye mascot, drawn as an ABSTRACT stand-in only: a blue disc and a dark
 *    pupil, not its artwork; the same panel at the right end (it shows the mascot again);
 *  - a cream board "BREAKFAST / LUNCH / DINNER / COFFEE" and, right, "SALAD BAR / TAKE AWAY / CATERING / SANDWICH", four
 *    lines of red capitals each (~8 cm), DejaVu Sans as a plain stand-in;
 *  - the cream name board: "MR BLOU I LOVE YOU" in black rounded condensed capitals (~0.2 m tall, ~0.11 m a
 *    letter) on a gentle arch, ends ~2.40 m, crown ~2.53 m, ~1.8 m long, each word laid flat on the arch (DejaVu Sans
 *    Bold condensed to 0.62, `KioskLettering.stretch`); a dark star at each end; "VEGAN" in green below
 *    (0.11 m, foot 2.32 m). The small "GBCO" mark is left out;
 *  - all five boards stand on a light grey backing frame 2.22-2.84 m.
 * Below the fascia: black menu chalkboards 1.8-2.18 m split by light wooden battens (at -1.16, -0.18, 0.51, 1.55 m) with
 * faint chalk lines (not the menu text); the opening with a glass vitrine 0.4 m tall over the left 2 m of the counter
 * (-1.3..0.7 m), plants and white bowls on it, a stack of white cups at the right; under the 0.95 m counter the yellow
 * corrugated cladding (`KioskHatch.ribs`, darker ribs every 8 cm).
 */
const OUT = lettering.lines as Record<string, {font: string; commands: KioskOutline['commands']}>;
const outline = (t: string): KioskOutline => ({font: `${OUT[t].font === 'dejavuSans' ? 'DejaVu Sans' : 'DejaVu Sans Bold'} (approximation)`, commands: OUT[t].commands});
/** width / height of a line's outline box (the kit scales the box to the line height) */
function aspect(t: string) {
  const xs: number[] = [], ys: number[] = [];
  for (const c of OUT[t].commands) for (const [x, y] of [[c.x, c.y], [c.x1, c.y1], [c.x2, c.y2]]) if (x !== undefined && y !== undefined) {xs.push(x); ys.push(y);}
  return (Math.max(...xs) - Math.min(...xs)) / (Math.max(...ys) - Math.min(...ys));
}
/** "MR BLOU I LOVE YOU" word by word on a parabolic arch: `height` capitals condensed to `stretch` of their width (smaller
 *  if the line would pass `maxWidth`), word gap 0.4 of the height, feet from `ends` at the outer words' centres up to
 *  `crown` on the board centre line. */
function arched(words: string[], maxHeight: number, maxWidth: number, ends: number, crown: number, stretch: number): KioskLettering[] {
  const k = words.map(t => aspect(t) * stretch).reduce((a, b) => a + b, 0) + 0.4 * (words.length - 1), height = Math.min(maxHeight, maxWidth / k);
  const w = words.map(t => aspect(t) * stretch * height), gap = 0.4 * height, total = k * height;
  let u = -total / 2;
  const centres = w.map(x => {const c = u + x / 2; u += x + gap; return c;});
  const half = Math.abs(centres[0]);
  return words.map((t, i) => ({text: t, outline: outline(t), height, stretch, bottom: crown - (crown - ends) * (centres[i] / half) ** 2, along: centres[i], role: 'lettering'}));
}
/** four red lines on a side board, centred, `h` tall at most and `maxWidth` wide at most */
const sideLines = (ts: string[], h: number, maxWidth: number): KioskLettering[] =>
  ts.map((t, i) => ({text: t, outline: outline(t), height: h, maxWidth, bottom: 2.69 - i * 0.125, role: 'vinylAccent'}));
/** the abstract eye-mascot stand-in on an end panel: a blue disc with a dark pupil */
const eye = (): KioskDecal[] => [
  {role: 'vinylDark', shape: 'ellipse', along: 0, bottom: 2.33, width: 0.24, height: 0.3},
  {role: 'void', shape: 'ellipse', along: 0, bottom: 2.47, width: 0.08, height: 0.08, layer: 1},
];
/** a chalkboard bay's faint chalk lines (not the menu text): three short strokes per bay between battens a0..a1 */
const chalk = (a0: number, a1: number): KioskDecal[] => [2.07, 1.98, 1.89].map((y, i) => (
  {role: 'solid', shape: 'rect', along: (a0 + a1) / 2 - (i === 1 ? 0.05 : 0), bottom: y, width: (a1 - a0) * (i === 0 ? 0.55 : 0.7), height: 0.018}));
const BATTENS = [-1.16, -0.18, 0.51, 1.55];

export const MR_BLOU: KioskSpec = {
  variant: 'herring', width: 4.6, depth: 2.1, wallHeight: 2.85, plinth: 0, post: 0.1, mullion: 0.06, frameDepth: 0.08,
  baseRail: 0.06, headRail: 0.06,
  faces: {
    front: {panels: [{kind: 'hatch', width: 1, decals: [
      ...BATTENS.map(a => ({role: 'trim', shape: 'rect', along: a, bottom: 1.8, width: 0.05, height: 0.38} as KioskDecal)),
      ...[-2.2, ...BATTENS, 2.2].slice(0, -1).flatMap((a, i, xs) => chalk(a + 0.06, (i + 1 < xs.length ? xs[i + 1] : 2.2) - 0.06)),
    ]}]},
    right: {panels: [{kind: 'louvre', width: 1, louvreFrom: 1.9}]},
    left: {panels: [{kind: 'louvre', width: 1, louvreFrom: 1.9}]},
    back: {panels: [{kind: 'louvre', width: 1, louvreFrom: 1.9}, {kind: 'louvre', width: 1, louvreFrom: 1.9}]},
  },
  hatch: {face: 'front', sill: 0.95, head: 1.8, counterDepth: 0.12, cover: 'none', aboveRole: 'void',
    vitrine: {height: 0.4, depth: 0.45, along: -0.3, width: 2.0},
    ribs: {pitch: 0.08, width: 0.03, role: 'deck'},
    items: [
      // plants and white bowls on the vitrine, a white cup stack and a dark coffee machine on the right counter
      {along: -1.05, width: 0.5, y0: 1.36, y1: 1.6, out0: -0.15, out1: 0.05, role: 'foliage'},
      {along: -0.45, width: 0.5, y0: 1.36, y1: 1.47, out0: -0.15, out1: 0.05, role: 'worktop'},
      {along: 0.3, width: 0.6, y0: 1.36, y1: 1.44, out0: -0.15, out1: 0.05, role: 'worktop'},
      {along: 1.0, width: 0.35, y0: 0.96, y1: 1.3, out0: -0.22, out1: -0.02, role: 'counter'},
      {along: 1.55, width: 0.16, y0: 0.96, y1: 1.6, out0: -0.2, out1: -0.04, role: 'worktop'},
    ]},
  roof: {kind: 'flat', thickness: 0.09, overhang: 0.06},
  signs: [
    // the light grey backing frame the five boards stand on
    {face: 'front', along: 0, bottom: 2.22, width: 4.58, height: 0.62, proud: 0.05, role: 'trim'},
    {face: 'front', along: -2.08, bottom: 2.27, width: 0.34, height: 0.54, proud: 0.14, role: 'poster', decals: eye()},
    {face: 'front', along: -1.505, bottom: 2.27, width: 0.75, height: 0.54, proud: 0.14,
      lettering: sideLines(['BREAKFAST', 'LUNCH', 'DINNER', 'COFFEE'], 0.08, 0.64)},
    {face: 'front', along: 0, bottom: 2.27, width: 2.2, height: 0.54, proud: 0.14, lettering: [
      ...arched(['MR', 'BLOU', 'I', 'LOVE', 'YOU'], 0.2, 1.82, 2.4, 2.53, 0.62),
      {text: 'VEGAN', outline: outline('VEGAN'), height: 0.11, bottom: 2.31, role: 'foliage'},
    ], decals: [
      {role: 'lettering', shape: 'star', along: -0.99, bottom: 2.34, width: 0.1, height: 0.1},
      {role: 'lettering', shape: 'star', along: 0.99, bottom: 2.34, width: 0.1, height: 0.1},
    ]},
    {face: 'front', along: 1.505, bottom: 2.27, width: 0.75, height: 0.54, proud: 0.14,
      lettering: sideLines(['SALAD BAR', 'TAKE AWAY', 'CATERING', 'SANDWICH'], 0.08, 0.64)},
    {face: 'front', along: 2.08, bottom: 2.27, width: 0.34, height: 0.54, proud: 0.14, role: 'poster', decals: eye()},
  ],
};

export function buildKioskMrBlou(_w: number, _d: number, b: BuildingTools) {
  addKiosk(b, MR_BLOU, {centre: footprints.rect.centre as [number, number], frontBearing: footprints.rect.frontBearing}, {
    frame: 'copper', solid: 'concrete', board: 'ochre', void: 'dark', counter: 'copper', glass: 'glass', sign: 'stone',
    lettering: 'gold', foliage: 'green', fascia: 'slate', roof: 'slate',
    trim: 'frame', poster: 'white', vinylAccent: 'red', vinylDark: 'blue', deck: 'bronze', worktop: 'white',
  });
}
